const { DateTime } = require('luxon');
const { fromKey, FORMAT } = require('./coupleDate');

// 'DD/MM/YYYY' (ngày chương kỷ niệm) → 'YYYY-MM-DD'; không đọc được → null.
function parseChapterDate(s) {
  const dt = DateTime.fromFormat(String(s ?? '').trim(), 'dd/MM/yyyy');
  return dt.isValid ? dt.toFormat(FORMAT) : null;
}

// Cùng ngày trong tháng ở một tháng trước đó (không tính hôm nay). Nếu hôm nay
// là ngày cuối tháng thì khớp thêm mọi ngày lớn hơn (vd. 28/02 khớp 29, 30, 31).
function matchesOnThisDay(dateKey, today) {
  const d = fromKey(dateKey);
  const t = fromKey(today);
  if (!d.isValid || !t.isValid) return { match: false, months_ago: 0 };
  const monthsAgo = (t.year - d.year) * 12 + (t.month - d.month);
  if (monthsAgo < 1) return { match: false, months_ago: monthsAgo };
  const lastDay = t.day === t.daysInMonth;
  const match = d.day === t.day || (lastDay && d.day > t.day);
  return { match, months_ago: monthsAgo };
}

// Cắt ≤ max ký tự ở ranh giới từ, thêm '…' khi bị cắt.
function excerpt(text, max = 160) {
  const s = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  const space = cut.lastIndexOf(' ');
  return (space > 0 ? cut.slice(0, space) : cut).replace(/[\s,.;:!?-]+$/, '') + '…';
}

module.exports = { parseChapterDate, matchesOnThisDay, excerpt };
