// Seed cho tính năng điểm danh + note chung:
//  1) Hai tài khoản riêng cho nam / nữ — chỉ tạo khi chưa có, mật khẩu lấy từ
//     env COUPLE_PASSWORD (repo công khai nên không ghi mật khẩu vào code).
//  2) Điền sẵn 345 ngày "đủ" (cả hai đã điểm danh) kết thúc hôm qua, để còn
//     đúng 20 ngày điểm danh nữa là tròn 365. Chỉ chạy một lần.
const logger = require('../logger');
const { Users, CheckIns, SharedNotes } = require('../models');
const { SECRET } = require('../constants');
const { hashPassword } = require('../graphql/utils/passwordHash');
const { todayKey, fromKey, toKey } = require('../graphql/utils/coupleDate');

const COUPLE_USERS = [
  { username: 'LHKD', full_name: 'Khánh Duy', partner: 'male', auto_check_in: true },
  { username: 'CNPT', full_name: 'Phương Thảo', partner: 'female', auto_check_in: false },
];

const TARGET_DAYS = 365;
const DAYS_LEFT = 20;

async function seedCoupleUsers(tenant) {
  const password = process.env.COUPLE_PASSWORD;
  for (const u of COUPLE_USERS) {
    const existing = await Users(tenant).findOne({ username: u.username }).lean();
    if (existing) {
      // Chỉ bổ sung field còn thiếu — không ghi đè thay đổi đã chỉnh tay trong DB.
      const patch = {};
      if (!existing.partner) patch.partner = u.partner;
      if (existing.auto_check_in === undefined) patch.auto_check_in = u.auto_check_in;
      if (Object.keys(patch).length) await Users(tenant).updateOne({ _id: existing._id }, patch);
      continue;
    }
    if (!password) {
      logger.error(`COUPLE_PASSWORD chưa đặt — bỏ qua tạo tài khoản ${u.username}`);
      continue;
    }
    await Users(tenant).insertMany([
      {
        username: u.username,
        full_name: u.full_name,
        partner: u.partner,
        auto_check_in: u.auto_check_in,
        password: await hashPassword(password, SECRET.SECRET_PASS + tenant),
        permission: 'ADMIN',
      },
    ]);
    logger.info(`Seeded couple user ${u.username} (${u.partner})`);
  }
}

async function seedCheckIns(tenant) {
  const Model = CheckIns(tenant);

  // Đã seed rồi thì thôi. Đếm theo is_seed (không đếm tổng) vì bản ghi tự
  // điểm danh hôm nay có thể đã được tạo trước khi seed kịp chạy.
  if ((await Model.countDocuments({ is_seed: true })) === 0) {
    const seedDays = TARGET_DAYS - DAYS_LEFT;
    const yesterday = fromKey(todayKey()).minus({ days: 1 });
    const ops = [];
    for (let i = seedDays - 1; i >= 0; i--) {
      const date = toKey(yesterday.minus({ days: i }));
      for (const partner of ['male', 'female']) {
        // Upsert (không insert) để không đụng bản ghi đã có cùng ngày/người.
        ops.push({
          updateOne: {
            filter: { date, partner },
            update: { $setOnInsert: { date, partner, is_seed: true, is_auto: false, user_id: '' } },
            upsert: true,
          },
        });
      }
    }
    await Model.bulkWrite(ops, { ordered: false });
    logger.info(`Seeded ${seedDays} full check-in days ending ${toKey(yesterday)}`);
  }

  // autoIndex tắt ở production → tự tạo index (gồm unique date+partner).
  // Lỗi (vd. dữ liệu trùng cũ) không được chặn khởi động; upsert vẫn giữ an toàn.
  await Model.createIndexes().catch((err) => logger.error(`check-ins index: ${err.message}`));
  await SharedNotes(tenant)
    .createIndexes()
    .catch((err) => logger.error(`shared-notes index: ${err.message}`));
}

async function seedCouple(tenant) {
  await seedCoupleUsers(tenant);
  await seedCheckIns(tenant);
}

module.exports = { seedCouple };
