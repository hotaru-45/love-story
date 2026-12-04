const { timingSafeEqual } = require('crypto');
const logger = require('../../logger');
const { runCheckinReminder } = require('../../services/checkinReminder');

function secretOk(given) {
  const expected = process.env.CRON_SECRET || '';
  if (!expected || !given) return false;
  const a = Buffer.from(String(given));
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

// POST /cron/checkin-reminder — GitHub Actions gọi lúc 18:00 VN (đồng thời
// đánh thức Render nếu đang ngủ). Bắt buộc header x-cron-secret = CRON_SECRET.
// ?force=1 bỏ qua điều kiện giờ (vẫn chỉ gửi khi chưa điểm danh & chưa nhắc).
module.exports = async function cronReminder(req, res) {
  const json = (code, body) => res.writeHead(code, { 'Content-Type': 'application/json' }).end(JSON.stringify(body));
  if (!secretOk(req.headers['x-cron-secret'])) return json(401, { error: 'Unauthorized' });
  try {
    const force = new URL(req.url, 'http://x').searchParams.get('force') === '1';
    const result = await runCheckinReminder({ force });
    logger.info(`cron reminder: ${JSON.stringify(result)}`);
    return json(200, result);
  } catch (err) {
    logger.error(err.stack || err.message);
    return json(500, { error: err.message });
  }
};
