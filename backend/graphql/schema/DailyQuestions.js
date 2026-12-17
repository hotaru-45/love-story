const auth = require('../auth');
const { composeResolvers } = require('@graphql-tools/resolvers-composition');
const { DailyAnswers, CheckIns, DailyQuestionDays } = require('../../models');
const { todayKey, fromKey, toKey } = require('../utils/coupleDate');
const { getCurrentMember } = require('../utils/coupleMember');
const { getMemberOrThrow, otherPartner } = require('../utils/requirePartner');
const {
  questionFor,
  shapeQuestionForViewer,
  cleanAnswer,
  summarizeAnswerDays,
  canAnswerLate,
  EPOCH,
} = require('../utils/dailyQuestion');
const { getOrCreateSettings } = require('../utils/loveStorySettings');
const { pinnedQuestion } = require('../utils/questionOfDay');
const { shapeGuessForViewer, canGuess, canScore, GUESS_SCORES } = require('../utils/guess');
const { notifyPartner, siteUrl } = require('../../services/notify');

const KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
// Số người đã trả lời trong ngày ứng với từng bộ lọc của sổ.
const HISTORY_FILTERS = { all: null, both: 2, one: 1 };

// Bản ghi cũ (trước khi lưu chữ câu hỏi) được điền bù khi sổ đọc tới, để sau này
// có sửa danh sách câu hỏi thì những ngày đã qua vẫn giữ đúng câu của ngày đó.
async function backfillQuestions(tenant, rows) {
  const ops = rows
    .filter((r) => r.answers.some((a) => !a.question))
    .map((r) => ({ date: r._id, q: r.answers.find((a) => a.question)?.question || questionFor(r._id)?.q }))
    .filter((x) => x.q)
    .map((x) => ({
      updateMany: { filter: { date: x.date, question: { $in: ['', null] } }, update: { $set: { question: x.q } } },
    }));
  if (!ops.length) return;
  // Điền bù chỉ là việc phụ: lỗi ghi không được làm hỏng việc đọc sổ.
  try {
    await DailyAnswers(tenant).bulkWrite(ops, { ordered: false });
  } catch (err) {
    console.error('backfill daily questions:', err.message);
  }
}

// Một ngày trong sổ từ các bản ghi của ngày đó (0–2 bản ghi).
function shapeDay(date, answers) {
  const pick = (p) => answers.find((a) => a.partner === p);
  const at = (p) => (pick(p)?.at ? new Date(pick(p).at).toISOString() : null);
  return {
    date,
    question: answers.find((a) => a.question)?.question || questionFor(date)?.q || null,
    male_answer: pick('male')?.answer || null,
    female_answer: pick('female')?.answer || null,
    male_at: at('male'),
    female_at: at('female'),
    male_late: Boolean(pick('male')?.late),
    female_late: Boolean(pick('female')?.late),
  };
}

// Câu của một ngày: ưu tiên chữ câu hỏi đã lưu kèm câu trả lời, sau đó tới câu đã
// chốt theo ngày (lần đầu thì chốt luôn) — thêm câu giữa ngày không đổi câu hôm nay.
async function questionOfDay(tenant, date, rows, { create = true } = {}) {
  const stored = rows.find((r) => r.question)?.question;
  if (stored) return stored;
  return (await pinnedQuestion(DailyQuestionDays(tenant), date, undefined, { create }))?.q || '';
}

async function todayView(context, me) {
  const date = todayKey();
  const rows = await DailyAnswers(context.tenant)
    .find({ date })
    .select({ partner: 1, answer: 1, question: 1, guess: 1, guess_score: 1, _id: 0 })
    .lean();
  const question = await questionOfDay(context.tenant, date, rows);
  return { ...shapeQuestionForViewer(date, rows, me, question || null), ...shapeGuessForViewer(rows, me) };
}

const resolvers = {
  Query: {
    Daily_question: async (parent, args, context) => {
      const me = await getCurrentMember(context);
      if (!me) throw new Error('You are not authenticated!');
      return todayView(context, me);
    },

    // Các ngày ĐÃ QUA: xem được câu của cả hai (kể cả khi hôm đó mình không trả lời).
    // filter=mine_missing: mọi ngày từ đầu sổ tới hôm qua mà người đang xem chưa trả
    // lời, kể cả ngày không ai trả lời (để tài khoản nam trả lời bù).
    Daily_answers_history: async (parent, args, context) => {
      const today = todayKey();
      const before = args.before && KEY_RE.test(args.before) && args.before < today ? args.before : today;
      const limit = Math.min(50, Math.max(1, args.limit || 20));
      const Model = DailyAnswers(context.tenant);

      if (args.filter === 'mine_missing') {
        const me = await getCurrentMember(context);
        if (!me?.partner) return [];
        const answered = new Set(await Model.distinct('date', { partner: me.partner, date: { $lt: before } }));
        const dates = [];
        for (let d = fromKey(before).minus({ days: 1 }); dates.length < limit; d = d.minus({ days: 1 })) {
          const key = toKey(d);
          if (key < EPOCH) break;
          if (!answered.has(key)) dates.push(key);
        }
        if (!dates.length) return [];
        const rows = await Model.find({ date: { $in: dates } }).lean();
        return dates.map((date) =>
          shapeDay(date, rows.filter((r) => r.date === date).map((r) => ({ ...r, at: r.created_at })))
        );
      }

      const wanted = Object.hasOwn(HISTORY_FILTERS, args.filter) ? HISTORY_FILTERS[args.filter] : null;
      const rows = await Model.aggregate([
        { $match: { date: { $lt: before } } },
        {
          $group: {
            _id: '$date',
            n: { $sum: 1 },
            answers: {
              $push: { partner: '$partner', answer: '$answer', question: '$question', at: '$created_at', late: '$late' },
            },
          },
        },
        ...(wanted ? [{ $match: { n: wanted } }] : []),
        { $sort: { _id: -1 } },
        { $limit: limit },
      ]);
      await backfillQuestions(context.tenant, rows);
      return rows.map((r) => shapeDay(r._id, r.answers));
    },

    Daily_answers_summary: async (parent, args, context) => {
      const me = await getCurrentMember(context);
      if (!me) throw new Error('You are not authenticated!');
      const today = todayKey();
      const [days, settings, guessCounts] = await Promise.all([
        DailyAnswers(context.tenant).aggregate([
          { $match: { date: { $lte: today } } },
          {
            $group: {
              _id: '$date',
              partners: { $addToSet: '$partner' },
              ontime: { $addToSet: { $cond: [{ $eq: ['$late', true] }, '$$REMOVE', '$partner'] } },
            },
          },
        ]),
        getOrCreateSettings(context.tenant),
        DailyAnswers(context.tenant).aggregate([
          { $match: { guess: { $nin: ['', null] }, guess_score: { $in: GUESS_SCORES }, date: { $lte: today } } },
          { $group: { _id: '$guess_score', n: { $sum: 1 } } },
        ]),
      ]);
      const countOf = (k) => guessCounts.find((g) => g._id === k)?.n || 0;
      return {
        guess_total: guessCounts.reduce((sum, g) => sum + g.n, 0),
        guess_right: countOf('right'),
        guess_close: countOf('close'),
        male_name: settings.couple_person1 || 'Anh',
        female_name: settings.couple_person2 || 'Em',
        me_partner: me.partner || '',
        ...summarizeAnswerDays(days.map((d) => ({ date: d._id, partners: d.partners, ontime: d.ontime })), today),
      };
    },
  },

  Mutation: {
    DailyGuess_submit: async (parent, args, context) => {
      const me = await getMemberOrThrow(context);
      const guess = cleanAnswer(args.guess);
      const date = todayKey();
      const Model = DailyAnswers(context.tenant);
      const rows = await Model.find({ date }).lean();
      const reason = canGuess(rows, me);
      if (reason) throw new Error(reason);
      // Điều kiện guess rỗng nằm ngay trong filter: hai request cùng lúc chỉ một cái ghi được.
      await Model.updateOne({ date, partner: me.partner, guess: { $in: ['', null] } }, { $set: { guess } });
      return todayView(context, me);
    },

    DailyGuess_score: async (parent, args, context) => {
      const me = await getMemberOrThrow(context);
      if (!GUESS_SCORES.includes(args.score)) throw new Error('Điểm không hợp lệ');
      const date = todayKey();
      const Model = DailyAnswers(context.tenant);
      const rows = await Model.find({ date }).lean();
      const reason = canScore(rows, me);
      if (reason) throw new Error(reason);
      await Model.updateOne({ date, partner: otherPartner(me.partner) }, { $set: { guess_score: args.score } });
      return todayView(context, me);
    },

    // Trả lời bù một ngày đã qua (chỉ tài khoản nam, chỉ ngày mình chưa trả lời).
    // Không tạo điểm danh cho ngày đó và không nối chuỗi: đánh dấu late.
    DailyAnswer_submit_late: async (parent, args, context) => {
      const me = await getMemberOrThrow(context);
      const date = String(args.date ?? '');
      const reason = canAnswerLate(me.partner, date, todayKey());
      if (reason) throw new Error(reason);
      const answer = cleanAnswer(args.answer);
      const Model = DailyAnswers(context.tenant);
      const sameDay = await Model.find({ date }).lean();
      if (sameDay.some((r) => r.partner === me.partner)) throw new Error('Ngày này anh đã trả lời rồi');
      const question = await questionOfDay(context.tenant, date, sameDay, { create: false });
      try {
        await Model.create({ date, partner: me.partner, user_id: me._id, answer, question, late: true });
      } catch (err) {
        if (err?.code === 11000) throw new Error('Ngày này anh đã trả lời rồi');
        throw err;
      }
      const rows = await Model.find({ date }).lean();
      return shapeDay(date, rows.map((r) => ({ ...r, at: r.created_at })));
    },

    // Trả lời (hoặc sửa) câu của HÔM NAY; trả lời xong tính luôn là đã điểm danh.
    DailyAnswer_submit: async (parent, args, context) => {
      const me = await getMemberOrThrow(context);
      const answer = cleanAnswer(args.answer);
      const date = todayKey();
      const sameDay = await DailyAnswers(context.tenant).find({ date }).select({ question: 1, _id: 0 }).lean();
      const question = await questionOfDay(context.tenant, date, sameDay);
      const before = await DailyAnswers(context.tenant).findOneAndUpdate(
        { date, partner: me.partner },
        { $set: { answer }, $setOnInsert: { user_id: me._id, question } },
        { upsert: true, returnDocument: 'before' }
      );
      await CheckIns(context.tenant).updateOne(
        { date, partner: me.partner },
        { $setOnInsert: { user_id: me._id, is_seed: false } },
        { upsert: true }
      );
      // Chỉ báo ở lần trả lời đầu tiên, sửa câu thì không báo lại.
      if (!before) {
        notifyPartner(context.tenant, otherPartner(me.partner), {
          push: {
            title: `${me.full_name || 'Người ấy'} đã trả lời câu hỏi hôm nay`,
            body: 'Trả lời để xem câu của nhau nhé',
            url: siteUrl('#check-in'),
            tag: `answer-${date}`,
          },
        });
      }
      return todayView(context, me);
    },
  },
};

const guard = [auth.check_tenant(), auth.authentication()];
const resolversComposition = {
  'Query.Daily_question': guard,
  'Query.Daily_answers_history': guard,
  'Query.Daily_answers_summary': guard,
  'Mutation.DailyAnswer_submit': guard,
  'Mutation.DailyAnswer_submit_late': guard,
  'Mutation.DailyGuess_submit': guard,
  'Mutation.DailyGuess_score': guard,
};

module.exports = composeResolvers(resolvers, resolversComposition);
