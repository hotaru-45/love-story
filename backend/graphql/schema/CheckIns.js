const auth = require('../auth');
const { composeResolvers } = require('@graphql-tools/resolvers-composition');
const { CheckIns, Users } = require('../../models');
const { todayKey, fromKey, toKey } = require('../utils/coupleDate');
const { getCurrentMember } = require('../utils/coupleMember');
const { getMemberOrThrow, otherPartner } = require('../utils/requirePartner');
const { notifyPartner, siteUrl } = require('../../services/notify');
const { cleanMood, groupDays } = require('../utils/moods');

const TARGET_DAYS = 365;

// Tài khoản bật auto_check_in được tự điểm danh "hôm nay" mỗi khi có người
// mở trang (Render free ngủ khi không có truy cập nên cron lúc nửa đêm không
// đáng tin). Người kia vẫn phải tự vào bấm, nên ngày nào đủ đôi vẫn là ngày
// người kia có mở trang — auto luôn đã chạy trước đó.
// Mỗi tiến trình chỉ chạy tối đa 1 lần/ngày/tenant (status bị poll 30s/lần).
const autoDoneFor = new Map(); // tenant -> 'YYYY-MM-DD'

async function applyAutoCheckIns(tenant) {
  const date = todayKey();
  if (autoDoneFor.get(tenant) === date) return;
  const autoUsers = await Users(tenant)
    .find({ auto_check_in: true, partner: { $in: ['male', 'female'] }, is_delete: { $ne: true } })
    .select({ partner: 1 })
    .lean();
  await Promise.all(
    autoUsers.map((u) =>
      CheckIns(tenant).updateOne(
        { date, partner: u.partner },
        { $setOnInsert: { user_id: String(u._id), is_auto: true, is_seed: false } },
        { upsert: true }
      )
    )
  );
  autoDoneFor.set(tenant, date);
}

// Gom bản ghi theo ngày → { date, male, female }, rồi tính số ngày đủ và chuỗi.
async function buildStatus(context) {
  const tenant = context.tenant;
  // Cố ý KHÔNG trả về ai được tự điểm danh — giao diện/Network không lộ gì.
  await applyAutoCheckIns(tenant);
  const [me, rows] = await Promise.all([
    getCurrentMember(context),
    CheckIns(tenant).find({}).select({ date: 1, partner: 1, mood: 1, _id: 0 }).lean(),
  ]);

  const days = groupDays(rows);
  const byDate = new Map(days.map((d) => [d.date, d]));
  const isFull = (key) => {
    const d = byDate.get(key);
    return Boolean(d?.male && d?.female);
  };

  const fullKeys = days.filter((d) => d.male && d.female).map((d) => d.date);

  // Chuỗi dài nhất: duyệt các ngày đủ theo thứ tự, liền kề thì cộng dồn.
  let best = 0;
  let run = 0;
  let prev = null;
  for (const key of fullKeys) {
    const dt = fromKey(key);
    run = prev && dt.diff(prev, 'days').days === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = dt;
  }

  // Chuỗi hiện tại: tính lùi từ hôm nay; hôm nay chưa đủ thì bắt đầu từ hôm qua
  // (chưa điểm danh hôm nay không có nghĩa là đã đứt chuỗi).
  const today = todayKey();
  let cursor = isFull(today) ? fromKey(today) : fromKey(today).minus({ days: 1 });
  let current = 0;
  while (isFull(toKey(cursor))) {
    current += 1;
    cursor = cursor.minus({ days: 1 });
  }

  const todayRow = byDate.get(today);
  return {
    today,
    year_start: fullKeys[0] || days[0]?.date || today,
    target_days: TARGET_DAYS,
    full_days: fullKeys.length,
    current_streak: current,
    best_streak: best,
    today_male: Boolean(todayRow?.male),
    today_female: Boolean(todayRow?.female),
    today_male_mood: todayRow?.male_mood || '',
    today_female_mood: todayRow?.female_mood || '',
    milestone_reached: fullKeys.length >= TARGET_DAYS,
    me,
    days,
  };
}

// Báo người kia khi mình vừa điểm danh (chỉ khi thật sự tạo bản ghi mới —
// bản ghi tự điểm danh không bao giờ đi qua đây nên không lộ auto_check_in).
function pushCheckedIn(context, me, result) {
  if (!result?.upsertedCount) return;
  notifyPartner(context.tenant, otherPartner(me.partner), {
    push: {
      title: `${me.full_name || 'Người ấy'} vừa điểm danh`,
      body: 'Vào điểm danh cho đủ đôi hôm nay nhé',
      url: siteUrl('#check-in'),
      tag: `checkin-${todayKey()}`,
    },
  });
}

const resolvers = {
  Query: {
    CheckIn_status: (parent, args, context) => buildStatus(context),
  },
  Mutation: {
    CheckIn_today: async (parent, args, context) => {
      const me = await getMemberOrThrow(context);

      // Upsert theo (ngày, người): bấm nhiều lần / 2 tab cùng lúc vẫn chỉ 1 bản ghi.
      // Chỉ $set mood khi có truyền — điểm danh lại không xoá cảm xúc đã chọn.
      const update = { $setOnInsert: { user_id: me._id, is_seed: false } };
      if (args.mood !== undefined && args.mood !== null) update.$set = { mood: cleanMood(args.mood) };
      const r = await CheckIns(context.tenant).updateOne({ date: todayKey(), partner: me.partner }, update, { upsert: true });
      pushCheckedIn(context, me, r);
      return buildStatus(context);
    },

    // Đổi cảm xúc hôm nay; chưa điểm danh thì tính luôn là điểm danh.
    CheckIn_set_mood: async (parent, args, context) => {
      const me = await getMemberOrThrow(context);
      const r = await CheckIns(context.tenant).updateOne(
        { date: todayKey(), partner: me.partner },
        { $setOnInsert: { user_id: me._id, is_seed: false }, $set: { mood: cleanMood(args.mood) } },
        { upsert: true }
      );
      pushCheckedIn(context, me, r);
      return buildStatus(context);
    },
  },
};

const resolversComposition = {
  'Query.CheckIn_status': [auth.check_tenant(), auth.authentication()],
  'Mutation.CheckIn_today': [auth.check_tenant(), auth.authentication()],
  'Mutation.CheckIn_set_mood': [auth.check_tenant(), auth.authentication()],
};

module.exports = composeResolvers(resolvers, resolversComposition);
