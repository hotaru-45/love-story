const auth = require('../auth');
const { composeResolvers } = require('@graphql-tools/resolvers-composition');
const { DateTime } = require('luxon');
const { StoryChapters, SharedNotes, DailyAnswers, Users } = require('../../models');
const { todayKey, ZONE, FORMAT } = require('../utils/coupleDate');
const { resolveUploadFile } = require('../utils/resolveUploadFile');
const { parseChapterDate, matchesOnThisDay, excerpt } = require('../utils/onThisDay');
const { questionFor } = require('../utils/dailyQuestion');

const MAX_ITEMS = 6;
const KIND_ORDER = { chapter: 0, answer: 1, note: 2 };

const noteDateKey = (createdAt) => DateTime.fromJSDate(new Date(createdAt)).setZone(ZONE).toFormat(FORMAT);

async function collect(tenant, today) {
  const [chapters, notes, answers, users] = await Promise.all([
    StoryChapters(tenant)
      .find({ is_delete: { $ne: true }, locked: { $ne: true } })
      .select({ date: 1, title: 1, content: 1, image: 1 })
      .lean(),
    SharedNotes(tenant)
      .find({ is_delete: { $ne: true } })
      .select({ content: 1, author_name: 1, created_at: 1 })
      .lean(),
    DailyAnswers(tenant).find({}).select({ date: 1, partner: 1, answer: 1, question: 1 }).lean(),
    Users(tenant)
      .find({ partner: { $in: ['male', 'female'] }, is_delete: { $ne: true } })
      .select({ partner: 1, full_name: 1 })
      .lean(),
  ]);
  const items = [];

  for (const c of chapters) {
    const date = parseChapterDate(c.date);
    if (!date) continue;
    const m = matchesOnThisDay(date, today);
    if (!m.match) continue;
    items.push({ kind: 'chapter', ref_id: String(c._id), date, months_ago: m.months_ago, title: c.title, excerpt: excerpt(c.content), image: c.image });
  }

  for (const n of notes) {
    const date = noteDateKey(n.created_at);
    const m = matchesOnThisDay(date, today);
    if (!m.match) continue;
    items.push({ kind: 'note', ref_id: String(n._id), date, months_ago: m.months_ago, title: `Note của ${n.author_name || 'tụi mình'}`, excerpt: excerpt(n.content) });
  }

  // Câu trả lời: chỉ những ngày CẢ HAI đã trả lời.
  const names = Object.fromEntries(users.map((u) => [u.partner, u.full_name || (u.partner === 'male' ? 'Anh' : 'Em')]));
  const byDate = new Map();
  for (const a of answers) {
    if (!a.answer) continue;
    const d = byDate.get(a.date) || {};
    d[a.partner] = a.answer;
    if (a.question) d.question = a.question;
    byDate.set(a.date, d);
  }
  for (const [date, d] of byDate) {
    if (!d.male || !d.female) continue;
    const m = matchesOnThisDay(date, today);
    if (!m.match) continue;
    items.push({
      kind: 'answer',
      ref_id: date,
      date,
      months_ago: m.months_ago,
      title: d.question || questionFor(date)?.q || 'Câu hỏi hôm ấy',
      excerpt: `${names.male || 'Anh'}: ${excerpt(d.male, 70)} · ${names.female || 'Em'}: ${excerpt(d.female, 70)}`,
    });
  }

  return items
    .sort((a, b) => a.months_ago - b.months_ago || KIND_ORDER[a.kind] - KIND_ORDER[b.kind])
    .slice(0, MAX_ITEMS);
}

const resolvers = {
  OnThisDayItem: {
    FILE_IMAGE: (parent, args, context) => (parent.image ? resolveUploadFile(context.tenant, parent.image) : null),
  },
  Query: {
    On_this_day: (parent, args, context) => collect(context.tenant, todayKey()),
  },
};

const resolversComposition = {
  'Query.On_this_day': [auth.check_tenant(), auth.authentication()],
};

module.exports = composeResolvers(resolvers, resolversComposition);
