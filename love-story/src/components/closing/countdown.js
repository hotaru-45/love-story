// Trò đùa "web sắp đóng cửa": mốc hết ngày 24/12/2026 giờ Việt Nam.
// Qua mốc thì thông báo tự biến mất — web không đóng gì cả.
export const CLOSING_DEADLINE = new Date('2026-12-24T23:59:59+07:00').getTime()

// Thời gian còn lại tới mốc (giờ không quấn theo ngày: còn 37 giờ là 37).
export function timeLeft(now, deadline = CLOSING_DEADLINE) {
  const ms = deadline - now
  const total = Math.max(0, Math.floor(ms / 1000))
  return {
    active: ms > 0,
    h: Math.floor(total / 3600),
    m: Math.floor((total % 3600) / 60),
    s: total % 60,
  }
}
