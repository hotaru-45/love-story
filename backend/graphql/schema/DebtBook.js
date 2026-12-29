// Trang ẩn "Anh nợ em". Server quyết định ai đã mở trang: mọi API trừ
// Debt_gate / Debt_unlock đều ném DEBT_LOCKED khi tài khoản chưa trả lời đúng.
const mongoose = require('mongoose');
const auth = require('../auth');
const { composeResolvers } = require('@graphql-tools/resolvers-composition');
const { DebtBook, DebtItems, Users } = require('../../models');
const { getCurrentMember } = require('../utils/coupleMember');
const { requirePartner, memberOnly } = require('../utils/requirePartner');
const { getOrCreateSettings } = require('../utils/loveStorySettings');
const {
  DEFAULT_QUESTION,
  DEFAULT_DEBTS,
  INVITATION_KEYS,
  normalizeAnswer,
  hashAnswer,
  checkAnswer,
  cleanDebtTitle,
  cleanDebtBody,
  cleanReply,
  cleanIcon,
  cleanQuestion,
  cleanInvitation,
  defaultInvitation,
  effectiveAnswerHash,
  shapeDebtItem,
  canWriteDebt,
  canReplyDebt,
  canEditReply,
  replyUpdate,
  createAttemptLimiter,
} = require('../utils/debtBook');

const LOCKED = 'DEBT_LOCKED';
const limiter = createAttemptLimiter();

// Tạo lười sổ "main" (upsert, an toàn khi 2 request cùng lúc) rồi nhận phần
// tạo các món nợ mặc định đúng 1 lần nhờ cập nhật atomic `seeded: false → true`.
async function ensureBook(tenant) {
  const Model = DebtBook(tenant);
  let book = await Model.findOne({ key: 'main' }).lean();
  if (!book) {
    const settings = await getOrCreateSettings(tenant);
    try {
      book = await Model.findOneAndUpdate(
        { key: 'main' },
        {
          $setOnInsert: {
            key: 'main',
            question: DEFAULT_QUESTION,
            // rỗng nếu settings chưa có start_date — xem effectiveAnswerHash
            answer_hash: effectiveAnswerHash(null, settings, tenant),
            unlocked_ids: [],
            seeded: false,
            invitation: defaultInvitation(settings),
          },
        },
        { upsert: true, returnDocument: 'after' }
      ).lean();
    } catch (err) {
      if (err?.code !== 11000) throw err;
      book = await Model.findOne({ key: 'main' }).lean();
    }
  }
  if (!book.seeded) await seedDefaults(tenant);
  return book;
}

async function seedDefaults(tenant) {
  const claimed = await DebtBook(tenant).findOneAndUpdate({ key: 'main', seeded: false }, { $set: { seeded: true } }).lean();
  if (!claimed) return;
  // Thất bại (chưa có tài khoản nam, insert lỗi) thì trả cờ về false để lần sau thử lại.
  const release = () => DebtBook(tenant).updateOne({ key: 'main' }, { $set: { seeded: false } });
  try {
    const male = await Users(tenant).findOne({ partner: 'male', is_delete: { $ne: true } }).select({ full_name: 1, username: 1 }).lean();
    if (!male) return void (await release());
    await DebtItems(tenant).insertMany(
      DEFAULT_DEBTS.map((d, i) => ({
        ...d,
        author_id: String(male._id),
        author_partner: 'male',
        author_name: male.full_name || male.username,
        sort_order: i + 1,
      }))
    );
  } catch (err) {
    await release();
    throw err;
  }
}

async function viewer(context) {
  const me = await getCurrentMember(context);
  if (!me) throw new Error('You are not authenticated!');
  const book = await ensureBook(context.tenant);
  return { me, book, unlocked: book.unlocked_ids.includes(me._id) };
}

async function requireUnlocked(context) {
  const v = await viewer(context);
  if (!v.unlocked) throw new Error(LOCKED);
  return v;
}

// Chỉ tài khoản nam được ghi (spec §2): tài khoản xem và tài khoản nữ chỉ đọc.
async function requireWriter(context) {
  const v = await requireUnlocked(context);
  requirePartner(v.me);
  if (!canWriteDebt(v.me)) throw new Error('Sổ này chỉ anh được viết. Em chỉ cần đọc thôi.');
  return v;
}

function shapeInvitation(inv) {
  const out = {};
  for (const k of INVITATION_KEYS) out[k] = inv?.[k] || '';
  return out;
}

async function findOwnItem(context, me, id) {
  if (!mongoose.isValidObjectId(id)) throw new Error('Không tìm thấy món nợ này');
  const doc = await DebtItems(context.tenant).findOne({ _id: id, is_delete: { $ne: true } }).lean();
  if (!doc) throw new Error('Không tìm thấy món nợ này');
  if (doc.author_id !== me._id) throw new Error('Chỉ người viết mới được sửa món nợ này');
  return doc;
}

const resolvers = {
  Query: {
    Debt_gate: async (parent, args, context) => {
      const { book, unlocked } = await viewer(context);
      return { question: book.question, unlocked };
    },

    Debt_page: async (parent, args, context) => {
      const { me, book } = await requireUnlocked(context);
      const docs = await DebtItems(context.tenant)
        .find({ is_delete: { $ne: true }, author_partner: 'male' })
        .sort({ sort_order: 1, created_at: 1 })
        .limit(300)
        .lean();
      return {
        me_partner: me.partner,
        can_write: canWriteDebt(me),
        can_reply: canReplyDebt(me),
        question: book.question,
        invitation: shapeInvitation(book.invitation),
        items: docs.map((d) => shapeDebtItem(d, me)),
      };
    },
  },

  Mutation: {
    Debt_unlock: async (parent, args, context) => {
      const { me, book, unlocked } = await viewer(context);
      if (unlocked) return { question: book.question, unlocked: true };
      // Mọi await phải xong TRƯỚC check: check → chấm → fail/reset chạy liền một mạch,
      // nếu không, nhiều request song song cùng lọt qua check rồi mới fail (dò được đáp án).
      const expected = effectiveAnswerHash(book, await getOrCreateSettings(context.tenant), context.tenant);
      const state = limiter.check(me._id);
      if (state.locked) throw new Error(`Sai nhiều lần quá rồi. Thử lại sau ${state.retryInMin} phút.`);
      if (!expected) throw new Error('Chưa có câu hỏi bí mật: hãy đặt ngày bắt đầu yêu nhau trong Cài đặt trước.');
      if (!checkAnswer(args.answer, expected, context.tenant)) {
        limiter.fail(me._id);
        const after = limiter.check(me._id);
        if (after.locked) throw new Error(`Chưa đúng. Thử lại sau ${after.retryInMin} phút.`);
        throw new Error(`Chưa đúng. Còn ${after.left} lần thử.`);
      }
      limiter.reset(me._id);
      await DebtBook(context.tenant).updateOne({ key: 'main' }, { $addToSet: { unlocked_ids: me._id } });
      return { question: book.question, unlocked: true };
    },

    Debt_lock: async (parent, args, context) => {
      const { me, book } = await viewer(context);
      await DebtBook(context.tenant).updateOne({ key: 'main' }, { $pull: { unlocked_ids: me._id } });
      return { question: book.question, unlocked: false };
    },

    DebtGate_update: async (parent, args, context) => {
      await requireWriter(context);
      const question = cleanQuestion(args.question);
      const answer = String(args.answer ?? '');
      if (!normalizeAnswer(answer)) {
        throw new Error('Đáp án phải có ít nhất một chữ hoặc số');
      }
      await DebtBook(context.tenant).updateOne({ key: 'main' }, { $set: { question, answer_hash: hashAnswer(answer, context.tenant) } });
      return { question, unlocked: true };
    },

    DebtInvitation_update: async (parent, args, context) => {
      await requireWriter(context);
      const patch = cleanInvitation(args);
      const $set = {};
      for (const [k, v] of Object.entries(patch)) $set[`invitation.${k}`] = v;
      const saved = Object.keys($set).length
        ? await DebtBook(context.tenant).findOneAndUpdate({ key: 'main' }, { $set }, { returnDocument: 'after' }).lean()
        : await DebtBook(context.tenant).findOne({ key: 'main' }).lean();
      return shapeInvitation(saved.invitation);
    },

    DebtItem_create: async (parent, args, context) => {
      const { me } = await requireWriter(context);
      const Model = DebtItems(context.tenant);
      const last = await Model.findOne({ is_delete: { $ne: true } }).sort({ sort_order: -1 }).select({ sort_order: 1 }).lean();
      const doc = await new Model({
        title: cleanDebtTitle(args.title),
        body: cleanDebtBody(args.body),
        icon: cleanIcon(args.icon),
        author_id: me._id,
        author_partner: me.partner,
        author_name: me.full_name || me.username,
        sort_order: (last?.sort_order || 0) + 1,
      }).save();
      return shapeDebtItem(doc.toObject(), me);
    },

    DebtItem_update: async (parent, args, context) => {
      const { me } = await requireWriter(context);
      const doc = await findOwnItem(context, me, args._id);
      const $set = {};
      if (args.title !== undefined && args.title !== null) $set.title = cleanDebtTitle(args.title);
      if (args.body !== undefined && args.body !== null) $set.body = cleanDebtBody(args.body);
      if (args.icon !== undefined && args.icon !== null) $set.icon = cleanIcon(args.icon);
      const saved = await DebtItems(context.tenant).findOneAndUpdate({ _id: doc._id }, { $set }, { returnDocument: 'after' }).lean();
      return shapeDebtItem(saved, me);
    },

    DebtItem_delete: async (parent, args, context) => {
      const { me } = await requireWriter(context);
      const doc = await findOwnItem(context, me, args._id);
      await DebtItems(context.tenant).updateOne({ _id: doc._id }, { is_delete: true });
      return true;
    },

    // Lời đáp chỉ đụng tới reply*, không bao giờ đụng lời của anh trong title/body.
    DebtReply_save: async (parent, args, context) => {
      const { me } = await requireUnlocked(context);
      requirePartner(me);
      if (!mongoose.isValidObjectId(args._id)) throw new Error('Không tìm thấy món nợ này');
      const doc = await DebtItems(context.tenant).findOne({ _id: args._id, is_delete: { $ne: true } }).lean();
      if (!doc) throw new Error('Không tìm thấy món nợ này');
      if (!canEditReply(me, doc)) throw new Error('Lời đáp mới chỉ em được viết.');
      const update = replyUpdate(doc, cleanReply(args.reply), me);
      if (!update) return shapeDebtItem(doc, me);
      // Lọc theo lời đáp vừa đọc: người kia vừa sửa thì báo, không ghi đè.
      const saved = await DebtItems(context.tenant)
        .findOneAndUpdate({ _id: doc._id, is_delete: { $ne: true }, reply: doc.reply || { $in: [null, ''] } }, update, { returnDocument: 'after' })
        .lean();
      if (!saved) throw new Error('Lời này vừa được sửa ở nơi khác, hãy tải lại trang.');
      return shapeDebtItem(saved, me);
    },
  },
};

const guard = [auth.check_tenant(), auth.authentication()];
const writeGuard = [...guard, memberOnly()];
const resolversComposition = {
  'Query.Debt_gate': guard,
  'Query.Debt_page': guard,
  'Mutation.Debt_unlock': guard,
  'Mutation.Debt_lock': guard,
  'Mutation.DebtGate_update': writeGuard,
  'Mutation.DebtInvitation_update': writeGuard,
  'Mutation.DebtItem_create': writeGuard,
  'Mutation.DebtItem_update': writeGuard,
  'Mutation.DebtItem_delete': writeGuard,
  'Mutation.DebtReply_save': writeGuard,
};

module.exports = composeResolvers(resolvers, resolversComposition);
