const auth = require('../auth');
const { composeResolvers } = require('@graphql-tools/resolvers-composition');
const { TimeCapsules } = require('../../models');
const { todayKey } = require('../utils/coupleDate');
const { getMemberOrThrow } = require('../utils/requirePartner');
const { getCurrentMember } = require('../utils/coupleMember');
const { shapeCapsuleForViewer, validateOpenAt } = require('../utils/capsuleView');
const { resolveUploadFile } = require('../utils/resolveUploadFile');

const TITLE_MAX = 80;
const CONTENT_MAX = 5000;

function cleanText(value, max, label) {
  const text = String(value ?? '').trim();
  if (!text) throw new Error(`${label} không được để trống`);
  if (text.length > max) throw new Error(`${label} tối đa ${max} ký tự`);
  return text;
}

async function findCapsule(context, id) {
  const doc = await TimeCapsules(context.tenant).findOne({ _id: id, is_delete: { $ne: true } }).lean();
  if (!doc) throw new Error('Không tìm thấy lá thư');
  return doc;
}

const resolvers = {
  // `voice` đã được shapeCapsuleForViewer làm rỗng khi thư còn khoá với người xem.
  TimeCapsule: {
    FILE_VOICE: (parent, args, context) => (parent.voice ? resolveUploadFile(context.tenant, parent.voice) : null),
  },

  Query: {
    Time_capsules: async (parent, args, context) => {
      const me = await getCurrentMember(context);
      if (!me) throw new Error('You are not authenticated!');
      const today = todayKey();
      const docs = await TimeCapsules(context.tenant)
        .find({ is_delete: { $ne: true } })
        .sort({ open_at: 1, created_at: 1 })
        .limit(200)
        .lean();
      return docs.map((d) => shapeCapsuleForViewer(d, me, today));
    },
  },

  Mutation: {
    TimeCapsule_create: async (parent, args, context) => {
      const me = await getMemberOrThrow(context);
      const today = todayKey();
      const Model = TimeCapsules(context.tenant);
      const doc = await new Model({
        title: cleanText(args.title, TITLE_MAX, 'Tiêu đề'),
        content: cleanText(args.content, CONTENT_MAX, 'Nội dung'),
        open_at: validateOpenAt(args.open_at, today),
        voice: String(args.voice ?? '').trim(),
        author_id: me._id,
        author_partner: me.partner,
        author_name: me.full_name || me.username,
      }).save();
      return shapeCapsuleForViewer(doc.toObject(), me, today);
    },

    TimeCapsule_update: async (parent, args, context) => {
      const me = await getMemberOrThrow(context);
      const today = todayKey();
      const doc = await findCapsule(context, args._id);
      if (doc.author_id !== me._id) throw new Error('Chỉ người viết mới được sửa lá thư này');
      if (today >= doc.open_at) throw new Error('Thư đã mở, không sửa được nữa');
      const update = {};
      if (args.title !== undefined && args.title !== null) update.title = cleanText(args.title, TITLE_MAX, 'Tiêu đề');
      if (args.content !== undefined && args.content !== null) update.content = cleanText(args.content, CONTENT_MAX, 'Nội dung');
      if (args.open_at !== undefined && args.open_at !== null) update.open_at = validateOpenAt(args.open_at, today);
      if (args.voice !== undefined && args.voice !== null) update.voice = String(args.voice).trim();
      // Điều kiện open_at > today trong filter: không sửa được thư vừa mở giữa chừng.
      const saved = await TimeCapsules(context.tenant)
        .findOneAndUpdate({ _id: doc._id, open_at: { $gt: today } }, update, { returnDocument: 'after' })
        .lean();
      if (!saved) throw new Error('Thư đã mở, không sửa được nữa');
      return shapeCapsuleForViewer(saved, me, today);
    },

    TimeCapsule_delete: async (parent, args, context) => {
      const me = await getMemberOrThrow(context);
      const doc = await findCapsule(context, args._id);
      if (doc.author_id !== me._id) throw new Error('Chỉ người viết mới được xoá lá thư này');
      await TimeCapsules(context.tenant).updateOne({ _id: doc._id }, { is_delete: true });
      return true;
    },

    TimeCapsule_mark_read: async (parent, args, context) => {
      const me = await getMemberOrThrow(context);
      const today = todayKey();
      const doc = await findCapsule(context, args._id);
      if (doc.author_id === me._id) throw new Error('Đây là thư của bạn');
      if (today < doc.open_at) throw new Error('Thư chưa tới ngày mở');
      const saved = await TimeCapsules(context.tenant)
        .findOneAndUpdate({ _id: doc._id }, { $addToSet: { read_by: me.partner } }, { returnDocument: 'after', timestamps: false })
        .lean();
      return shapeCapsuleForViewer(saved, me, today);
    },
  },
};

const guard = [auth.check_tenant(), auth.authentication()];
const resolversComposition = {
  'Query.Time_capsules': guard,
  'Mutation.TimeCapsule_create': guard,
  'Mutation.TimeCapsule_update': guard,
  'Mutation.TimeCapsule_delete': guard,
  'Mutation.TimeCapsule_mark_read': guard,
};

module.exports = composeResolvers(resolvers, resolversComposition);
