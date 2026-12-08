const auth = require('../auth');
const { composeResolvers } = require('@graphql-tools/resolvers-composition');
const { DailyAnswers, CheckIns } = require('../../models');
const { todayKey } = require('../utils/coupleDate');
const { getCurrentMember } = require('../utils/coupleMember');
const { getMemberOrThrow, otherPartner } = require('../utils/requirePartner');
const { questionFor, shapeQuestionForViewer, cleanAnswer } = require('../utils/dailyQuestion');
const { notifyPartner, siteUrl } = require('../../services/notify');

const KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

async function todayView(context, me) {
  const date = todayKey();
  const rows = await DailyAnswers(context.tenant).find({ date }).select({ partner: 1, answer: 1, _id: 0 }).lean();
  return shapeQuestionForViewer(date, rows, me);
}

const resolvers = {
  Query: {
    Daily_question: async (parent, args, context) => {
      const me = await getCurrentMember(context);
      if (!me) throw new Error('You are not authenticated!');
      return todayView(context, me);
    },

    // Các ngày ĐÃ QUA: xem được câu của cả hai (kể cả khi hôm đó mình không trả lời).
    Daily_answers_history: async (parent, args, context) => {
      const today = todayKey();
      const before = args.before && KEY_RE.test(args.before) && args.before < today ? args.before : today;
      const limit = Math.min(50, Math.max(1, args.limit || 20));
      const rows = await DailyAnswers(context.tenant)
        .aggregate([
          { $match: { date: { $lt: before } } },
          { $group: { _id: '$date', answers: { $push: { partner: '$partner', answer: '$answer' } } } },
          { $sort: { _id: -1 } },
          { $limit: limit },
        ]);
      return rows.map((r) => ({
        date: r._id,
        question: questionFor(r._id)?.q ?? null,
        male_answer: r.answers.find((a) => a.partner === 'male')?.answer || null,
        female_answer: r.answers.find((a) => a.partner === 'female')?.answer || null,
      }));
    },
  },

  Mutation: {
    // Trả lời (hoặc sửa) câu của HÔM NAY; trả lời xong tính luôn là đã điểm danh.
    DailyAnswer_submit: async (parent, args, context) => {
      const me = await getMemberOrThrow(context);
      const answer = cleanAnswer(args.answer);
      const date = todayKey();
      const before = await DailyAnswers(context.tenant).findOneAndUpdate(
        { date, partner: me.partner },
        { $set: { answer }, $setOnInsert: { user_id: me._id } },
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
  'Mutation.DailyAnswer_submit': guard,
};

module.exports = composeResolvers(resolvers, resolversComposition);
