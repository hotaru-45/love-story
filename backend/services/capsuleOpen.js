// Việc hằng ngày: báo người nhận khi một lá thư hẹn giờ tới ngày mở.
// Mỗi thư được "nhận phần" bằng updateOne atomic trước khi gửi → không trùng.
const { TimeCapsules } = require('../models');
const { DateTime } = require('luxon');
const { ZONE } = require('../graphql/utils/coupleDate');
const { otherPartner } = require('../graphql/utils/requirePartner');
const { notifyPartner, siteUrl, delivered } = require('./notify');
const { mailLayout, escapeHtml } = require('./mailTemplate');

function buildOpenMail(capsule) {
  const writtenOn = capsule.created_at
    ? DateTime.fromJSDate(new Date(capsule.created_at)).setZone(ZONE).toFormat('dd/MM')
    : '';
  const who = capsule.author_partner === 'male' ? 'anh' : 'em';
  const url = siteUrl('#capsules');
  const subject = `💌 Có một lá thư ${who} viết${writtenOn ? ` từ ${writtenOn}` : ''} vừa mở`;
  const html = mailLayout({
    emblem: '💌',
    heading: 'Một lá thư vừa mở',
    bodyHtml: `<p style="margin:0">Lá thư <strong>“${escapeHtml(capsule.title)}”</strong> mà ${escapeHtml(
      capsule.author_name || who
    )} viết${writtenOn ? ` từ ${writtenOn}` : ''} đã tới ngày được mở.</p>`,
    ctaText: 'Mở thư',
    ctaUrl: url,
  });
  const text = `Lá thư "${capsule.title}" đã tới ngày được mở. Đọc tại: ${url}`;
  return { subject, html, text };
}

async function runCapsuleOpen({ tenant, today, test }) {
  if (test) return { skipped: 'test' };
  const Model = TimeCapsules(tenant);
  const due = await Model.find({
    open_at: { $lte: today },
    opened_notified: { $ne: true },
    is_delete: { $ne: true },
  }).lean();
  let opened = 0;
  for (const c of due) {
    const claimed = await Model.updateOne(
      { _id: c._id, opened_notified: { $ne: true } },
      { opened_notified: true },
      { timestamps: false }
    );
    if (claimed.modifiedCount !== 1) continue;
    const r = await notifyPartner(tenant, otherPartner(c.author_partner), {
      mail: buildOpenMail(c),
      push: { title: 'Có một lá thư vừa mở', body: c.title, url: siteUrl('#capsules'), tag: `capsule-${c._id}` },
    });
    // Không tới được ai → gỡ đánh dấu để lần chạy sau thử lại.
    if (!delivered([r])) {
      await Model.updateOne({ _id: c._id }, { opened_notified: false }, { timestamps: false });
      continue;
    }
    opened += 1;
  }
  return { opened };
}

module.exports = { runCapsuleOpen, buildOpenMail };
