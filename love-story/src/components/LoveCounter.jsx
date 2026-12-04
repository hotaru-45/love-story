import { useEffect, useState } from 'react'
import { useLoveStoryData } from '../hooks/loveStoryDataContext'

function getElapsed(startDate) {
  const start = new Date(startDate).getTime()
  if (Number.isNaN(start)) return null
  const diff = Math.max(0, Date.now() - start)

  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  }
}

const pad = (n) => String(n).padStart(2, '0')

// Số ngày là con số chính (to, serif); giờ/phút/giây là phụ. Dùng
// tabular-nums để chữ số không nhảy bề ngang mỗi giây.
export default function LoveCounter() {
  const { coupleInfo } = useLoveStoryData()
  const [elapsed, setElapsed] = useState(() => getElapsed(coupleInfo.startDate))

  useEffect(() => {
    const id = setInterval(() => setElapsed(getElapsed(coupleInfo.startDate)), 1000)
    return () => clearInterval(id)
  }, [coupleInfo.startDate])

  if (!elapsed) return null

  return (
    <div className="mx-auto flex w-fit flex-col items-center gap-4 sm:flex-row sm:gap-8">
      <div className="flex items-baseline gap-3">
        <span className="font-display text-6xl font-medium lining-nums tabular-nums leading-none text-blush sm:text-7xl">
          {elapsed.days.toLocaleString('vi-VN')}
        </span>
        <span className="text-sm uppercase tracking-[0.25em] text-mist">ngày</span>
      </div>

      <span aria-hidden="true" className="hidden h-12 w-px bg-white/15 sm:block" />

      <div className="flex items-center gap-5">
        {[
          ['giờ', elapsed.hours],
          ['phút', elapsed.minutes],
          ['giây', elapsed.seconds],
        ].map(([label, value]) => (
          <div key={label} className="flex flex-col items-center">
            <span className="font-display text-3xl lining-nums tabular-nums leading-none text-blush">{pad(value)}</span>
            <span className="mt-1.5 text-xs uppercase tracking-[0.2em] text-dusk">{label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
