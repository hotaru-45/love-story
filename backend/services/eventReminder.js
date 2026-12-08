// Việc hằng ngày: nhắc cả hai trước sự kiện (remind_days_before) và đúng ngày.
// Khoá chống trùng last_reminded_for = '<ngày>' hoặc '<ngày>#0', nhận phần atomic.
const { CoupleEvents } = require('../models');
const { reminderKeyFor, daysLeft } = require('../graphql/utils/eventDates');
const { fromKey } = require('../graphql/utils/coupleDate');
const { notifyPartner, siteUrl, delivered } = require('./notify');
const { mailLayout, escapeHtml } = require('./mailTemplate');

function buildEventMail(event, key, today) {
  const occ = key.replace('#0', '');
  const left = daysLeft(occ, today);
  const when = fromKey(occ).toFormat('dd/MM/yyyy');
  const url = siteUrl('#top');
  const subject = left === 0 ? `🎉 Hôm nay là ${event.title}` : `⏳ Còn ${left} ngày nữa là ${event.title}`;
  const line =
    left === 0
      ? `Hôm nay (${when}) là <strong>${escapeHtml(event.title)}</strong> rồi đó.`
      : `Còn <strong>${left}</strong> ngày nữa là <strong>${escapeHtml(event.title)}</strong> (${when}).`;
  const html = mailLayout({ heading: left === 0 ? 'Là hôm nay!' : 'Sắp tới rồi', bodyHtml: `<p style="margin:0">${line}</p>`, ctaText: 'Xem đếm ngược', ctaUrl: url });
  const text = `${left === 0 ? `Hôm nay là ${event.title}` : `Còn ${left} ngày nữa là ${event.title} (${when})`}. ${url}`;
  return { subject, html, text, left };
}

async function runEventReminder({ tenant, today, test }) {
  if (test) return { skipped: 'test' };
  const Model = CoupleEvents(tenant);
  const events = await Model.find({ is_delete: { $ne: true } }).lean();
  let reminded = 0;
  for (const e of events) {
    const key = reminderKeyFor(e, today);
    if (!key) continue;
    const claimed = await Model.updateOne(
      { _id: e._id, last_reminded_for: { $ne: key } },
      { last_reminded_for: key },
      { timestamps: false }
    );
    if (claimed.modifiedCount !== 1) continue;
    const { left, ...mail } = buildEventMail(e, key, today);
    const push = { title: mail.subject, body: left === 0 ? 'Là hôm nay!' : `Còn ${left} ngày`, url: siteUrl('#top'), tag: `event-${e._id}` };
    const results = await Promise.all(['male', 'female'].map((p) => notifyPartner(tenant, p, { mail, push })));
    // Không tới được ai → trả khoá để lần chạy sau thử lại.
    if (!delivered(results)) {
      await Model.updateOne({ _id: e._id, last_reminded_for: key }, { last_reminded_for: e.last_reminded_for || '' }, { timestamps: false });
      continue;
    }
    reminded += 1;
  }
  return { reminded };
}

module.exports = { runEventReminder, buildEventMail };
