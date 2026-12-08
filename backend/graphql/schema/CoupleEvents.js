const auth = require('../auth');
const { composeResolvers } = require('@graphql-tools/resolvers-composition');
const { CoupleEvents } = require('../../models');
const EventSchema = require('../../models/schemas/T2008_CoupleEvents');
const { todayKey, fromKey } = require('../utils/coupleDate');
const { getMemberOrThrow } = require('../utils/requirePartner');
const { getOrCreateSettings } = require('../utils/loveStorySettings');
const { nextOccurrence, autoMilestones, daysLeft, shouldResetReminder } = require('../utils/eventDates');

const TITLE_MAX = 80;
const KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
// Khi settings chưa có start_date thì dùng ngày bắt đầu đã biết của hai đứa.
const DEFAULT_START = '2025-12-24';

const startKeyOf = (v) => (typeof v === 'string' && KEY_RE.test(v.slice(0, 10)) ? v.slice(0, 10) : DEFAULT_START);

function cleanTitle(t) {
  const s = String(t ?? '').trim();
  if (!s) throw new Error('Tên sự kiện không được để trống');
  if (s.length > TITLE_MAX) throw new Error(`Tên sự kiện tối đa ${TITLE_MAX} ký tự`);
  return s;
}
function cleanDate(d) {
  const s = String(d ?? '').trim();
  if (!KEY_RE.test(s) || !fromKey(s).isValid) throw new Error('Ngày không hợp lệ');
  return s;
}
function cleanKind(k) {
  if (k === undefined || k === null) return undefined;
  if (!EventSchema.statics.KINDS.includes(k)) throw new Error('Loại sự kiện không hợp lệ');
  return k;
}
function cleanRemind(r) {
  if (r === undefined || r === null) return undefined;
  if (!EventSchema.statics.REMIND_OPTIONS.includes(r)) throw new Error('Số ngày nhắc trước chỉ nhận 0, 1, 3 hoặc 7');
  return r;
}

function shapeEvent(doc, today) {
  const occ = nextOccurrence(doc, today);
  return {
    _id: String(doc._id),
    title: doc.title,
    kind: doc.kind,
    date: occ || doc.date,
    // Ngày gốc đã lưu: form sửa dùng cái này, không dùng lần xảy ra kế tiếp.
    base_date: doc.date,
    days_left: occ ? daysLeft(occ, today) : null,
    auto: false,
    repeat_yearly: Boolean(doc.repeat_yearly),
    remind_days_before: doc.remind_days_before ?? 1,
  };
}

const resolvers = {
  Query: {
    Couple_events_upcoming: async (parent, args, context) => {
      const today = todayKey();
      const limit = Math.min(20, Math.max(1, args.limit || 6));
      const [docs, settings] = await Promise.all([
        CoupleEvents(context.tenant).find({ is_delete: { $ne: true } }).limit(200).lean(),
        getOrCreateSettings(context.tenant),
      ]);
      const own = docs.map((d) => shapeEvent(d, today)).filter((e) => e.days_left !== null);
      const auto = autoMilestones(startKeyOf(settings?.start_date), today).map((m) => ({
        ...m,
        days_left: daysLeft(m.date, today),
        repeat_yearly: false,
        remind_days_before: 0,
      }));
      return [...own, ...auto].sort((a, b) => a.days_left - b.days_left || (a.title < b.title ? -1 : 1)).slice(0, limit);
    },
  },

  Mutation: {
    // Cả hai đều thêm/sửa/xoá được mọi sự kiện.
    CoupleEvent_create: async (parent, args, context) => {
      const me = await getMemberOrThrow(context);
      const Model = CoupleEvents(context.tenant);
      const doc = await new Model({
        title: cleanTitle(args.title),
        date: cleanDate(args.date),
        kind: cleanKind(args.kind) || 'other',
        repeat_yearly: Boolean(args.repeat_yearly),
        remind_days_before: cleanRemind(args.remind_days_before) ?? 1,
        created_by: me._id,
      }).save();
      return shapeEvent(doc.toObject(), todayKey());
    },

    CoupleEvent_update: async (parent, args, context) => {
      await getMemberOrThrow(context);
      const update = {};
      if (args.title != null) update.title = cleanTitle(args.title);
      if (args.date != null) update.date = cleanDate(args.date);
      if (args.kind != null) update.kind = cleanKind(args.kind);
      if (args.repeat_yearly != null) update.repeat_yearly = Boolean(args.repeat_yearly);
      if (args.remind_days_before != null) update.remind_days_before = cleanRemind(args.remind_days_before);
      const prev = await CoupleEvents(context.tenant).findOne({ _id: args._id, is_delete: { $ne: true } }).lean();
      if (!prev) throw new Error('Không tìm thấy sự kiện');
      // Đổi ngày / lặp lại thật sự → cho phép nhắc lại theo ngày mới.
      if (shouldResetReminder(prev, update)) update.last_reminded_for = '';
      const doc = await CoupleEvents(context.tenant)
        .findOneAndUpdate({ _id: args._id, is_delete: { $ne: true } }, update, { returnDocument: 'after' })
        .lean();
      if (!doc) throw new Error('Không tìm thấy sự kiện');
      return shapeEvent(doc, todayKey());
    },

    CoupleEvent_delete: async (parent, args, context) => {
      await getMemberOrThrow(context);
      const r = await CoupleEvents(context.tenant).updateOne({ _id: args._id, is_delete: { $ne: true } }, { is_delete: true });
      if (!r.matchedCount) throw new Error('Không tìm thấy sự kiện');
      return true;
    },
  },
};

const guard = [auth.check_tenant(), auth.authentication()];
const resolversComposition = {
  'Query.Couple_events_upcoming': guard,
  'Mutation.CoupleEvent_create': guard,
  'Mutation.CoupleEvent_update': guard,
  'Mutation.CoupleEvent_delete': guard,
};

module.exports = composeResolvers(resolvers, resolversComposition);
