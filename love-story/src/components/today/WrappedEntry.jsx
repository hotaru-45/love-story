import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Sparkles } from 'lucide-react'
import { useLoveStoryData } from '../../hooks/loveStoryDataContext'

// Lối vào "Một năm của mình" trên dải Hôm nay.
export default function WrappedEntry() {
  const { coupleInfo } = useLoveStoryData()
  const [now] = useState(() => Date.now())
  const start = coupleInfo.startDate ? new Date(String(coupleInfo.startDate).slice(0, 10)) : null
  const days = start && !Number.isNaN(start.getTime()) ? Math.max(0, Math.floor((now - start.getTime()) / 86400000)) : null

  return (
    <Link
      to="/nam-cua-minh"
      className="surface group flex items-center gap-4 rounded-[2rem] p-5 transition-colors duration-200 hover:bg-white/[0.06] sm:p-6 md:col-span-2"
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gold/15 text-gold">
        <Sparkles className="h-6 w-6" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-xl text-blush">Một năm của mình</span>
        <span className="block text-sm text-mist">
          {days ? `${days.toLocaleString('vi-VN')} ngày, kể lại trong một phút` : 'Kể lại một năm, trong một phút'}
        </span>
      </span>
      <ChevronRight className="h-5 w-5 text-dusk transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
    </Link>
  )
}
