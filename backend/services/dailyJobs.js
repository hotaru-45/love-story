// Các việc chạy hằng ngày (nhắc điểm danh, mở thư hẹn giờ, nhắc sự kiện…).
// Được gọi từ endpoint cron (GitHub Actions 8h & 18h giờ VN) và CronJob dự
// phòng trong server — nên có thể chạy nhiều lần/ngày. Mỗi job tự "nhận phần"
// bằng một cập nhật atomic trước khi gửi để không bao giờ gửi trùng.
const logger = require('../logger');
const { todayKey } = require('../graphql/utils/coupleDate');

const COMPANY_CODE = 'LOVESTORY';
const registry = new Map();

function registerDailyJob(name, fn) {
  registry.set(name, fn);
}

async function findLoveStoryTenant() {
  const { Companies } = require('../models');
  const company = await Companies().findOne({ code_company: COMPANY_CODE }).lean();
  return company?.id_tenant || null;
}

// deps chỉ dùng trong test: tiêm findTenant / danh sách job / ngày.
async function runDailyJobs({ force = false, test = false } = {}, deps = {}) {
  const findTenant = deps.findTenant || findLoveStoryTenant;
  const jobs = deps.jobs || registry;
  const tenant = await findTenant();
  if (!tenant) return { skipped: 'không có tenant' };
  const today = deps.today || todayKey();
  const results = {};
  for (const [name, fn] of jobs) {
    try {
      results[name] = await fn({ tenant, today, force, test });
    } catch (err) {
      logger.error(`daily job ${name}: ${err.stack || err.message}`);
      results[name] = { error: err.message };
    }
  }
  return results;
}

registerDailyJob('checkinReminder', ({ force, test }) =>
  require('./checkinReminder').runCheckinReminder({ force, test })
);

registerDailyJob('capsuleOpen', (ctx) => require('./capsuleOpen').runCapsuleOpen(ctx));
registerDailyJob('eventReminder', (ctx) => require('./eventReminder').runEventReminder(ctx));
registerDailyJob('backup', (ctx) => require('./backup').runBackup(ctx));

// Có job lỗi → endpoint trả 500 để GitHub Actions thử lại (thiếu tenant chỉ là bỏ qua).
function hasJobError(results) {
  if (results?.error) return true;
  return Object.values(results || {}).some((r) => r && typeof r === 'object' && r.error);
}

module.exports = { registerDailyJob, runDailyJobs, hasJobError };
