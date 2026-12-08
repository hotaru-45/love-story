import { BatteryLow, CloudRain, Heart, Leaf, MessageCircleHeart, Smile } from 'lucide-react'

// Bảng 6.1 của spec: màu chữ trên nền tối đều ≥ 4.5:1, luôn đi kèm icon + nhãn.
export const DAILY_MOODS = [
  { key: 'happy', label: 'Vui', Icon: Smile, colorClass: 'text-amber-300' },
  { key: 'loving', label: 'Yêu', Icon: Heart, colorClass: 'text-rose-400' },
  { key: 'calm', label: 'Bình yên', Icon: Leaf, colorClass: 'text-emerald-300' },
  { key: 'tired', label: 'Mệt', Icon: BatteryLow, colorClass: 'text-mist' },
  { key: 'sad', label: 'Buồn', Icon: CloudRain, colorClass: 'text-sky-300' },
  { key: 'missing', label: 'Nhớ nhau', Icon: MessageCircleHeart, colorClass: 'text-violet-300' },
]

export const moodMeta = (key) => DAILY_MOODS.find((m) => m.key === key) || null
export const moodLabel = (key) => moodMeta(key)?.label || ''
