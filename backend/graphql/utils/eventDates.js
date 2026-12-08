const { fromKey, FORMAT } = require('./coupleDate');

const fmt = (dt) => dt.toFormat(FORMAT);

function daysLeft(dateKey, today) {
  return Math.round(fromKey(dateKey).diff(fromKey(today), 'days').days);
}

// Lần xảy ra kế tiếp (tính cả hôm nay). Sự kiện một lần đã qua → null.
// Hằng năm rơi vào 29/02 → năm không nhuận dùng 28/02 (luxon tự kẹp về cuối tháng).
function nextOccurrence({ date, repeat_yearly }, today) {
  if (!repeat_yearly) return date >= today ? date : null;
  const base = fromKey(date);
  const t = fromKey(today);
  // Không chiếu ngược về trước ngày gốc: sự kiện hằng năm ở tương lai bắt đầu từ năm của nó.
  const from = Math.max(t.year, base.year);
  for (let y = from; y <= from + 1; y++) {
    const occ = base.plus({ years: y - base.year });
    if (fmt(occ) >= today) return fmt(occ);
  }
  return null;
}

// Mốc tự sinh từ ngày bắt đầu yêu: "Tròn N tháng yêu" kế tiếp (bỏ khi N chia
// hết cho 12 — đã có mốc năm) và "Kỷ niệm N năm" kế tiếp. Không lưu DB.
function autoMilestones(startDate, today) {
  if (!startDate || !fromKey(startDate).isValid) return [];
  const start = fromKey(startDate);
  const list = [];
  let n = 1;
  while (fmt(start.plus({ months: n })) < today) n += 1;
  if (n % 12 !== 0) {
    list.push({ _id: `auto-month-${n}`, title: `Tròn ${n} tháng yêu`, date: fmt(start.plus({ months: n })), kind: 'anniversary', auto: true });
  }
  let y = 1;
  while (fmt(start.plus({ years: y })) < today) y += 1;
  list.push({ _id: `auto-year-${y}`, title: `Kỷ niệm ${y} năm`, date: fmt(start.plus({ years: y })), kind: 'anniversary', auto: true });
  return list;
}

// Khoá chống nhắc trùng: nhắc trước N ngày → '<ngày>', đúng ngày → '<ngày>#0'.
function reminderKeyFor(event, today) {
  const occ = nextOccurrence(event, today);
  if (!occ) return null;
  const left = daysLeft(occ, today);
  if (left === 0) return `${occ}#0`;
  if (event.remind_days_before > 0 && left === event.remind_days_before) return occ;
  return null;
}

// Chỉ reset khoá nhắc khi ngày hoặc chế độ lặp THẬT SỰ đổi (sửa tên thì không),
// nếu không mỗi lần sửa sẽ gửi lại mail nhắc.
function shouldResetReminder(prev, update) {
  if (update.date !== undefined && update.date !== prev.date) return true;
  if (update.repeat_yearly !== undefined && Boolean(update.repeat_yearly) !== Boolean(prev.repeat_yearly)) return true;
  return false;
}

module.exports = { nextOccurrence, autoMilestones, daysLeft, reminderKeyFor, shouldResetReminder };
