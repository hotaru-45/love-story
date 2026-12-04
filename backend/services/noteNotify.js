// Báo qua email cho NOTIFY_TO (tài khoản nam) khi tài khoản nữ viết note mới.
// Gửi nền (không chặn request tạo note); lỗi gửi chỉ ghi log.
const logger = require('../logger');
const { sendMail, isMailConfigured } = require('../utils/mailer');

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function buildNoteMail({ authorName, content, siteUrl }) {
  const subject = `💌 ${authorName} vừa viết một note mới`;
  const html = `<!doctype html><html lang="vi"><body style="margin:0;background:#0d0a10;padding:32px 16px;font-family:'Segoe UI',Roboto,Arial,sans-serif">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center">
    <table role="presentation" width="100%" style="max-width:480px;background:#fbf6ee;border-radius:24px;padding:32px;color:#3a2a30" cellspacing="0" cellpadding="0">
      <tr><td style="font-family:'Times New Roman',Times,serif;font-size:22px;color:#be123c">${escapeHtml(authorName)} vừa để lại một note</td></tr>
      <tr><td style="padding-top:18px">
        <div style="background:#ffe4e6;border-radius:16px;padding:18px 20px;font-family:'Times New Roman',Times,serif;font-size:18px;line-height:1.6;color:#3a2a30;white-space:pre-wrap">${escapeHtml(content)}</div>
      </td></tr>
      <tr><td align="center" style="padding-top:24px">
        <a href="${escapeHtml(siteUrl)}" style="display:inline-block;background:#e11d48;color:#ffffff;text-decoration:none;font-weight:600;font-size:15px;padding:12px 24px;border-radius:999px">Xem bảng note</a>
      </td></tr>
    </table>
  </td></tr></table></body></html>`;
  const text = `${authorName} vừa viết một note mới:\n\n${content}\n\nXem tại: ${siteUrl}`;
  return { subject, html, text };
}

function notifyNewNote({ author, content }) {
  const to = process.env.NOTIFY_TO;
  if (!to || !isMailConfigured() || author?.partner !== 'female') return;
  const mail = buildNoteMail({
    authorName: author.full_name || author.username || 'Em',
    content,
    siteUrl: process.env.SITE_URL || 'https://hotaru-45.github.io/love-story/',
  });
  sendMail({ to, ...mail })
    .then(() => logger.info('Note notify sent'))
    .catch((err) => logger.error(`Note notify failed: ${err.message}`));
}

module.exports = { notifyNewNote, buildNoteMail };
