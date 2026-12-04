const auth = require('../auth');
const { composeResolvers } = require('@graphql-tools/resolvers-composition');
const { CheckIns, Users } = require('../../models');
const { todayKey, fromKey, toKey } = require('../utils/coupleDate');
const { getCurrentMember } = require('../utils/coupleMember');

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
    CheckIns(tenant).find({}).select({ date: 1, partner: 1, _id: 0 }).lean(),
  ]);

  const byDate = new Map();
  for (const r of rows) {
    const d = byDate.get(r.date) || { date: r.date, male: false, female: false };
    d[r.partner] = true;
    byDate.set(r.date, d);
  }
  const days = [...byDate.values()].sort((a, b) => (a.date < b.date ? -1 : 1));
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
    milestone_reached: fullKeys.length >= TARGET_DAYS,
    me,
    days,
  };
}

const resolvers = {
  Query: {
    CheckIn_status: (parent, args, context) => buildStatus(context),
  },
  Mutation: {
    CheckIn_today: async (parent, args, context) => {
      const me = await getCurrentMember(context);
      if (!me) throw new Error('You are not authenticated!');
      if (!me.partner) throw new Error('Tài khoản này chỉ để xem, hãy đăng nhập bằng tài khoản riêng để điểm danh');

      // Upsert theo (ngày, người): bấm nhiều lần / 2 tab cùng lúc vẫn chỉ 1 bản ghi.
      await CheckIns(context.tenant).updateOne(
        { date: todayKey(), partner: me.partner },
        { $setOnInsert: { user_id: me._id, is_seed: false } },
        { upsert: true }
      );
      return buildStatus(context);
    },
  },
};

const resolversComposition = {
  'Query.CheckIn_status': [auth.check_tenant(), auth.authentication()],
  'Mutation.CheckIn_today': [auth.check_tenant(), auth.authentication()],
};

module.exports = composeResolvers(resolvers, resolversComposition);
