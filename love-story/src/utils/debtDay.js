// Ngày tròn một năm: là "ngày lập" của mọi tờ giấy nợ, và là ngày duy nhất
// trang chính hiện cửa vào trang "Anh nợ em". Tính theo giờ máy (giờ Việt Nam).
export const DEBT_DAY = { year: 2026, month: 12, day: 24 }
export const DEBT_DAY_TEXT = '24/12/2026'

export function isDebtDay(now = new Date()) {
  return (
    now.getFullYear() === DEBT_DAY.year && now.getMonth() + 1 === DEBT_DAY.month && now.getDate() === DEBT_DAY.day
  )
}

// Số mili-giây tới nửa đêm kế tiếp: để trang đang mở tự hiện/ẩn cửa khi qua ngày.
export function msUntilMidnight(now = new Date()) {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1)
  return next - now
}
