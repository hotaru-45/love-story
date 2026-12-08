const { timingSafeEqual } = require('crypto');
const logger = require('../../logger');
const { runDailyJobs, hasJobError } = require('../../services/dailyJobs');

function secretOk(given) {
  const expected = process.env.CRON_SECRET || '';
  if (!expected || !given) return false;
  const a = Buffer.from(String(given));
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

// POST /cron/checkin-reminder — GitHub Actions gọi lúc 08:00 và 18:00 VN (đồng
// thời đánh thức Render nếu đang ngủ). Chạy mọi việc hằng ngày (nhắc điểm
// danh, mở thư hẹn giờ, nhắc sự kiện); mỗi việc tự quyết định có chạy không.
// Bắt buộc header x-cron-secret = CRON_SECRET.
// ?force=1 bỏ qua điều kiện giờ (vẫn chống gửi trùng).
// ?test=1 gửi mail nhắc xem thử tới NOTIFY_TO (không gửi cho nữ).
module.exports = async function cronReminder(req, res) {
  const json = (code, body) => res.writeHead(code, { 'Content-Type': 'application/json' }).end(JSON.stringify(body));
  if (!secretOk(req.headers['x-cron-secret'])) return json(401, { error: 'Unauthorized' });
  try {
    const params = new URL(req.url, 'http://x').searchParams;
    const jobs = await runDailyJobs({
      force: params.get('force') === '1',
      test: params.get('test') === '1',
    });
    logger.info(`cron daily jobs: ${JSON.stringify(jobs)}`);
    // Job lỗi → 500 để workflow thử lại (mỗi job tự chống gửi trùng nên gọi lại an toàn).
    return json(hasJobError(jobs) ? 500 : 200, { jobs });
  } catch (err) {
    logger.error(err.stack || err.message);
    return json(500, { error: err.message });
  }
};
