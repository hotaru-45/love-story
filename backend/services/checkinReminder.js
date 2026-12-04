// Nhắc điểm danh qua email: 18:00 (giờ VN) mà tài khoản nữ chưa điểm danh thì
// gửi một lá thư nhỏ tới REMINDER_TO. Mỗi ngày tối đa 1 mail (đánh dấu
// `last_reminder_date` trên user) nên gọi nhiều lần cũng an toàn.
const logger = require('../logger');
const { Companies, Users, CheckIns } = require('../models');
const { sendMail, isMailConfigured } = require('../utils/mailer');
const { todayKey, now } = require('../graphql/utils/coupleDate');

const COMPANY_CODE = 'LOVESTORY';
const REMIND_HOUR = 18;
const TARGET_DAYS = 365;

const LINES = [
  'Hôm nay em bận lắm hả? Ghé qua một chút, chạm vào trái tim nhỏ của tụi mình nha.',
  'Anh đang đứng đợi ở góc điểm danh nè, thiếu mỗi em là trái tim hôm nay sáng lên rồi.',
  'Một ngày dài rồi, nghỉ tay một xíu, vào điểm danh để anh biết em vẫn nhớ tụi mình nha.',
  'Trái tim hôm nay vẫn còn chờ em đó. Chỉ một cái chạm thôi là đủ đôi rồi.',
  'Nhắc khẽ thôi: hôm nay mình chưa “có mặt” cùng nhau. Vào điểm danh với anh nhé.',
];

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function buildMail({ herName, hisName, left, siteUrl, date }) {
  const line = LINES[Number(date.replace(/-/g, '')) % LINES.length];
  const countdown =
    left > 0
      ? `Còn <strong>${left}</strong> trái tim nữa là tròn một năm — có một bất ngờ đang đợi hai đứa.`
      : 'Tụi mình đã đủ 365 trái tim rồi — tiếp tục giữ lửa mỗi ngày nha.';
  const subject = `${herName} ơi, hôm nay mình chưa điểm danh nè 💗`;
  const html = `<!doctype html><html lang="vi"><body style="margin:0;background:#0d0a10;padding:32px 16px;font-family:'Segoe UI',Roboto,Arial,sans-serif">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center">
    <table role="presentation" width="100%" style="max-width:480px;background:#fbf6ee;border-radius:24px;padding:36px 32px;color:#3a2a30" cellspacing="0" cellpadding="0">
      <tr><td align="center" style="font-size:40px;line-height:1">💌</td></tr>
      <tr><td align="center" style="padding-top:12px;font-family:'Times New Roman',Times,serif;font-size:26px;color:#3a2a30">${escapeHtml(herName)} ơi,</td></tr>
      <tr><td style="padding-top:18px;font-family:'Times New Roman',Times,serif;font-size:18px;line-height:1.6;color:#3a2a30">${escapeHtml(line)}</td></tr>
      <tr><td style="padding-top:14px;font-size:15px;line-height:1.6;color:#5a4650">${countdown}</td></tr>
      <tr><td align="center" style="padding-top:28px">
        <a href="${escapeHtml(siteUrl)}" style="display:inline-block;background:#e11d48;color:#ffffff;text-decoration:none;font-weight:600;font-size:16px;padding:14px 28px;border-radius:999px">Điểm danh với anh 💗</a>
      </td></tr>
      <tr><td align="right" style="padding-top:28px;font-family:'Times New Roman',Times,serif;font-style:italic;font-size:18px;color:#be123c">— ${escapeHtml(hisName)}</td></tr>
    </table>
    <p style="max-width:480px;margin:16px auto 0;font-size:12px;color:#a08d99">Thư nhắc tự động lúc 18:00 mỗi ngày khi em chưa điểm danh.</p>
  </td></tr></table></body></html>`;
  const text = `${herName} ơi,\n\n${line}\n\n${left > 0 ? `Còn ${left} trái tim nữa là tròn một năm.` : ''}\n\nĐiểm danh tại: ${siteUrl}\n\n— ${hisName}`;
  return { subject, html, text };
}

// force: bỏ qua giờ 18:00 (dùng khi test thủ công). Trả về lý do để log/trả về endpoint.
// test: gửi bản xem thử tới NOTIFY_TO (không gửi cho nữ, không kiểm tra/đánh dấu gì).
async function runCheckinReminder({ force = false, test = false } = {}) {
  if (test) return sendTestReminder();
  const to = process.env.REMINDER_TO;
  if (!to) return { sent: false, reason: 'REMINDER_TO chưa đặt' };
  if (!isMailConfigured()) return { sent: false, reason: 'SMTP chưa cấu hình' };
  if (!force && now().hour < REMIND_HOUR) return { sent: false, reason: 'chưa tới 18:00' };

  const company = await Companies().findOne({ code_company: COMPANY_CODE }).lean();
  if (!company) return { sent: false, reason: 'không có tenant' };
  const tenant = company.id_tenant;
  const date = todayKey();

  const her = await Users(tenant).findOne({ partner: 'female', is_delete: { $ne: true } }).lean();
  if (!her) return { sent: false, reason: 'không có tài khoản nữ' };
  if (await CheckIns(tenant).exists({ date, partner: 'female' })) return { sent: false, reason: 'đã điểm danh' };
  if (her.last_reminder_date === date) return { sent: false, reason: 'hôm nay đã nhắc' };

  // Đánh dấu TRƯỚC khi gửi (atomic) để 2 lần gọi cùng lúc không gửi trùng.
  const claimed = await Users(tenant).updateOne(
    { _id: her._id, last_reminder_date: { $ne: date } },
    { last_reminder_date: date }
  );
  if (!claimed.modifiedCount) return { sent: false, reason: 'hôm nay đã nhắc' };

  const him = await Users(tenant).findOne({ partner: 'male', is_delete: { $ne: true } }).lean();
  const [fullRows] = await CheckIns(tenant).aggregate([
    { $group: { _id: '$date', n: { $sum: 1 } } },
    { $match: { n: { $gte: 2 } } },
    { $count: 'full' },
  ]);
  const left = Math.max(0, TARGET_DAYS - (fullRows?.full || 0));

  const mail = buildMail({
    herName: her.full_name || 'Em',
    hisName: him?.full_name || 'Anh',
    left,
    siteUrl: process.env.SITE_URL || 'https://hotaru-45.github.io/love-story/',
    date,
  });

  try {
    await sendMail({ to, ...mail });
  } catch (err) {
    // Gửi lỗi → gỡ đánh dấu để lần gọi sau thử lại.
    await Users(tenant).updateOne({ _id: her._id, last_reminder_date: date }, { last_reminder_date: '' });
    throw err;
  }
  logger.info(`Checkin reminder sent for ${date}`);
  return { sent: true, date };
}

async function sendTestReminder() {
  const to = process.env.NOTIFY_TO;
  if (!to) return { sent: false, reason: 'NOTIFY_TO chưa đặt' };
  if (!isMailConfigured()) return { sent: false, reason: 'SMTP chưa cấu hình' };
  const company = await Companies().findOne({ code_company: COMPANY_CODE }).lean();
  const tenant = company?.id_tenant;
  const her = tenant ? await Users(tenant).findOne({ partner: 'female', is_delete: { $ne: true } }).lean() : null;
  const him = tenant ? await Users(tenant).findOne({ partner: 'male', is_delete: { $ne: true } }).lean() : null;
  const date = todayKey();
  const mail = buildMail({
    herName: her?.full_name || 'Em',
    hisName: him?.full_name || 'Anh',
    left: 20,
    siteUrl: process.env.SITE_URL || 'https://hotaru-45.github.io/love-story/',
    date,
  });
  await sendMail({ to, ...mail, subject: `[Thử] ${mail.subject}` });
  logger.info('Test reminder sent');
  return { sent: true, test: true, date };
}

module.exports = { runCheckinReminder, buildMail };
