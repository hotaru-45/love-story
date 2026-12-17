const auth = require('../auth');
const { composeResolvers } = require('@graphql-tools/resolvers-composition');
const models = require('../../models');
const { todayKey } = require('../utils/coupleDate');
const { getCurrentMember } = require('../utils/coupleMember');
const { getOrCreateSettings } = require('../utils/loveStorySettings');
const { buildWrapped } = require('../utils/wrapped');

const alive = { is_delete: { $ne: true } };

const resolvers = {
  Query: {
    Wrapped_summary: async (parent, args, context) => {
      const me = await getCurrentMember(context);
      if (!me) throw new Error('You are not authenticated!');
      const t = context.tenant;
      const today = todayKey();
      // Cố ý không đọc auto_check_in hay is_seed: tổng kết không lộ ai được tự điểm danh.
      const [settings, checkins, answers, notes, photos_count, chapters, chat_count, bucket, capsules_count, pings_total] =
        await Promise.all([
          getOrCreateSettings(t),
          models.CheckIns(t).find({ date: { $lte: today } }).select({ date: 1, partner: 1, mood: 1, _id: 0 }).lean(),
          models.DailyAnswers(t)
            .find({ date: { $lte: today } })
            .select({ date: 1, partner: 1, answer: 1, question: 1, guess: 1, guess_score: 1, _id: 0 })
            .lean(),
          models.SharedNotes(t).find(alive).select({ author_partner: 1, created_at: 1, _id: 0 }).lean(),
          models.GalleryPhotos(t).countDocuments(alive),
          models.StoryChapters(t).find(alive).select({ date: 1, created_at: 1, lat: 1, lng: 1, _id: 0 }).lean(),
          models.ChatMessages(t).countDocuments(alive),
          models.BucketItems(t).find(alive).select({ done: 1, done_at: 1, _id: 0 }).lean(),
          models.TimeCapsules(t).countDocuments(alive),
          models.Pings(t).countDocuments({}),
        ]);
      return buildWrapped(
        { settings, checkins, answers, notes, photos_count, chapters, chat_count, bucket, capsules_count, pings_total },
        today
      );
    },
  },
};

module.exports = composeResolvers(resolvers, {
  'Query.Wrapped_summary': [auth.check_tenant(), auth.authentication()],
});
