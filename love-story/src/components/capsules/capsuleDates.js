import dayjs from 'dayjs'

export const formatKey = (key) => (key ? dayjs(key).format('DD/MM/YYYY') : '')

// Lần tròn năm kế tiếp (sau hôm nay) tính từ ngày bắt đầu yêu.
export function nextAnniversary(startDate, today = dayjs()) {
  const start = dayjs(startDate)
  if (!startDate || !start.isValid()) return null
  let years = Math.max(1, today.year() - start.year())
  let next = start.add(years, 'year')
  while (!next.isAfter(today, 'day')) {
    years += 1
    next = start.add(years, 'year')
  }
  return { years, date: next }
}
