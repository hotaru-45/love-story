import { HandHeart, Heart, Moon, Sparkles } from 'lucide-react'

// 4 loại "cái chạm". `noun` dùng trong câu đếm: "2 cái ôm", "1 nụ hôn".
export const PING_META = [
  { key: 'hug', label: 'Ôm', noun: 'cái ôm', Icon: HandHeart },
  { key: 'kiss', label: 'Hôn', noun: 'nụ hôn', Icon: Heart },
  { key: 'miss', label: 'Nhớ', noun: 'lần nhớ', Icon: Sparkles },
  { key: 'goodnight', label: 'Ngủ ngon', noun: 'lời chúc ngủ ngon', Icon: Moon },
]

const NOUN = Object.fromEntries(PING_META.map((m) => [m.key, m.noun]))

// [{kind,count}] → "2 cái ôm, 1 nụ hôn" (bỏ loại 0). Không có gì → ''.
export function describePings(counts = []) {
  return counts
    .filter((c) => c.count > 0)
    .map((c) => `${c.count} ${NOUN[c.kind] || c.kind}`)
    .join(', ')
}
