// 4 loại "cái chạm". `art`: hình ở components/ui/Art.jsx. `noun` dùng trong câu đếm: "2 cái ôm", "1 nụ hôn".
export const PING_META = [
  { key: 'hug', label: 'Ôm', noun: 'cái ôm', art: 'hug' },
  { key: 'kiss', label: 'Hôn', noun: 'nụ hôn', art: 'kiss' },
  { key: 'miss', label: 'Nhớ', noun: 'lần nhớ', art: 'miss' },
  { key: 'goodnight', label: 'Ngủ ngon', noun: 'lời chúc ngủ ngon', art: 'sleep' },
]

const NOUN = Object.fromEntries(PING_META.map((m) => [m.key, m.noun]))

// [{kind,count}] → "2 cái ôm, 1 nụ hôn" (bỏ loại 0). Không có gì → ''.
export function describePings(counts = []) {
  return counts
    .filter((c) => c.count > 0)
    .map((c) => `${c.count} ${NOUN[c.kind] || c.kind}`)
    .join(', ')
}
