// Note mới: push cho người kia (cả hai chiều); riêng note của nữ thì gửi thêm
// mail cho nam (NOTIFY_TO). Gửi nền qua notifyPartner, lỗi chỉ ghi log.
const { mailLayout, escapeHtml } = require('./mailTemplate');
const { notifyPartner, siteUrl: buildSiteUrl } = require('./notify');

function buildNoteMail({ authorName, content, siteUrl }) {
  const subject = `💌 ${authorName} vừa viết một note mới`;
  const html = mailLayout({
    heading: `${authorName} vừa để lại một note`,
    bodyHtml: `<div style="background:#ffe4e6;border-radius:16px;padding:18px 20px;font-family:'Times New Roman',Times,serif;font-size:18px;line-height:1.6;color:#3a2a30;white-space:pre-wrap">${escapeHtml(content)}</div>`,
    ctaText: 'Xem bảng note',
    ctaUrl: siteUrl,
  });
  const text = `${authorName} vừa viết một note mới:\n\n${content}\n\nXem tại: ${siteUrl}`;
  return { subject, html, text };
}

function notifyNewNote({ tenant, author, content }) {
  if (author?.partner !== 'male' && author?.partner !== 'female') return;
  const authorName = author.full_name || author.username || (author.partner === 'female' ? 'Em' : 'Anh');
  const to = author.partner === 'female' ? 'male' : 'female';
  const push = { title: `${authorName} vừa viết một note mới`, body: String(content).slice(0, 120), url: buildSiteUrl('#notes'), tag: `note-${Date.now()}` };
  const mail = author.partner === 'female' ? buildNoteMail({ authorName, content, siteUrl: buildSiteUrl() }) : undefined;
  // Không await: gửi nền, notifyPartner tự nuốt lỗi.
  notifyPartner(tenant, to, { mail, push });
}

module.exports = { notifyNewNote, buildNoteMail };
