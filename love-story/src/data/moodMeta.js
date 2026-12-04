import { Sun, CloudRain, Laugh, Moon, Heart } from 'lucide-react'

// Theme theo mood — thuần hiển thị, không phải nội dung của cặp đôi nên vẫn
// giữ tĩnh ở FE. `Icon` là SVG (lucide) thay cho emoji; `gradient` dùng làm
// nền khi chương chưa có ảnh; `tint` là màu chữ/viền của chip mood.
export const moodMeta = {
  happy: {
    label: 'Vui',
    Icon: Sun,
    gradient: 'from-amber-300/80 via-orange-400/70 to-rose-500/80',
    tint: 'text-amber-200 border-amber-200/30 bg-amber-300/10',
  },
  sad: {
    label: 'Lắng đọng',
    Icon: CloudRain,
    gradient: 'from-slate-500/80 via-indigo-500/70 to-slate-700/90',
    tint: 'text-indigo-200 border-indigo-200/30 bg-indigo-300/10',
  },
  funny: {
    label: 'Hài hước',
    Icon: Laugh,
    gradient: 'from-yellow-300/80 via-lime-400/70 to-emerald-500/80',
    tint: 'text-lime-200 border-lime-200/30 bg-lime-300/10',
  },
  deep: {
    label: 'Sâu lắng',
    Icon: Moon,
    gradient: 'from-indigo-500/80 via-purple-600/70 to-rose-600/80',
    tint: 'text-violet-200 border-violet-200/30 bg-violet-300/10',
  },
  love: {
    label: 'Yêu thương',
    Icon: Heart,
    gradient: 'from-rose-400/80 via-pink-500/70 to-red-600/80',
    tint: 'text-rose-200 border-rose-200/30 bg-rose-300/10',
  },
}

// Dữ liệu cũ/sai có thể mang mood không có trong bảng — rơi về `love` thay
// vì làm crash cả trang khi đọc `theme.gradient`.
export function getMood(mood) {
  return moodMeta[mood] || moodMeta.love
}
