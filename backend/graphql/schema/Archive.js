const mongoose = require('mongoose');
const auth = require('../auth');
const { composeResolvers } = require('@graphql-tools/resolvers-composition');
const models = require('../../models');
const { todayKey } = require('../utils/coupleDate');
const { getCurrentMember } = require('../utils/coupleMember');
const { getOrCreateSettings } = require('../utils/loveStorySettings');
const { groupDays } = require('../utils/moods');
const { filterArchive, collectFileIds } = require('../utils/archive');

const alive = { is_delete: { $ne: true } };

function checkinStats(rows) {
  const full = groupDays(rows).filter((d) => d.male && d.female).map((d) => d.date);
  let best = 0;
  let run = 0;
  let prev = null;
  for (const key of full) {
    const t = Date.parse(`${key}T00:00:00Z`);
    run = prev !== null && t - prev === 86400000 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = t;
  }
  return { full_days: full.length, best_streak: best };
}

const resolvers = {
  Query: {
    Archive_data: async (parent, args, context) => {
      const me = await getCurrentMember(context);
      if (!me) throw new Error('You are not authenticated!');
      const t = context.tenant;
      const today = todayKey();
      const [settings, chapters, gallery, chat, notes, answers, bucket, capsules, checkins, book, debtItems] = await Promise.all([
        getOrCreateSettings(t),
        models.StoryChapters(t).find(alive).sort({ sort_order: 1 }).lean(),
        models.GalleryPhotos(t).find(alive).sort({ sort_order: 1 }).lean(),
        models.ChatMessages(t).find(alive).sort({ sort_order: 1 }).lean(),
        models.SharedNotes(t).find(alive).sort({ created_at: 1 }).lean(),
        models.DailyAnswers(t).find({ date: { $lt: today } }).select({ date: 1, partner: 1, answer: 1, question: 1 }).lean(),
        models.BucketItems(t).find(alive).sort({ sort_order: 1 }).lean(),
        models.TimeCapsules(t).find(alive).sort({ open_at: 1 }).lean(),
        models.CheckIns(t).find({}).select({ date: 1, partner: 1, mood: 1, _id: 0 }).lean(),
        models.DebtBook(t).findOne({ key: 'main' }).lean(),
        models.DebtItems(t).find({ ...alive, author_partner: 'male' }).sort({ sort_order: 1 }).lean(),
      ]);
      const raw = {
        settings,
        chapters,
        gallery,
        chat,
        notes,
        answers,
        bucket,
        capsules,
        checkin: checkinStats(checkins),
        debt: book ? { invitation: book.invitation || {}, items: debtItems } : null,
        debt_unlocked_ids: book?.unlocked_ids || [],
      };
      // id cũ không phải ObjectId thì bỏ qua (tránh lỗi cast làm hỏng cả bản lưu trữ).
      const ids = collectFileIds(raw).filter((id) => mongoose.isValidObjectId(id));
      const uploads = ids.length
        ? await models.UploadFiles(t).find({ _id: { $in: ids } }).select({ FILE: 1 }).lean()
        : [];
      raw.files = new Map(uploads.map((u) => [String(u._id), u.FILE]));
      return JSON.stringify(filterArchive(raw, me, today));
    },
  },
};

module.exports = composeResolvers(resolvers, {
  'Query.Archive_data': [auth.check_tenant(), auth.authentication()],
});
