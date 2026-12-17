import { Heart } from 'lucide-react'
import { moodMeta } from '../../data/dailyMoodMeta'
import CountUp from './CountUp'

export function Eyebrow({ children }) {
  return <p className="text-xs font-medium uppercase tracking-[0.32em] text-gold">{children}</p>
}

export function Big({ children }) {
  return <p className="font-display text-7xl font-medium leading-none text-blush sm:text-8xl">{children}</p>
}

export function Line({ children }) {
  return <p className="max-w-md text-lg leading-relaxed text-mist text-balance">{children}</p>
}

export function MoodColumn({ name, moods }) {
  const top = moods.slice(0, 3)
  return (
    <div className="flex flex-1 flex-col items-center gap-3">
      <p className="font-display text-2xl text-blush">{name}</p>
      {top.length ? (
        <ul className="flex flex-col gap-2">
          {top.map(({ mood, count }, i) => {
            const meta = moodMeta(mood)
            const Icon = meta?.Icon || Heart
            return (
              <li key={mood} className={`flex items-center gap-2 ${i === 0 ? 'text-lg' : 'text-sm'}`}>
                <Icon className={`h-5 w-5 ${meta?.colorClass || 'text-rose-300'}`} aria-hidden="true" />
                <span className="text-blush">{meta?.label || mood}</span>
                <span className="text-dusk tabular-nums">{count} ngày</span>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="text-sm text-dusk">Chưa chọn cảm xúc nào</p>
      )}
    </div>
  )
}

export function Tile({ Icon, value, label, instant }) {
  return (
    <div className="surface flex flex-col items-center gap-1 rounded-3xl px-4 py-5">
      <Icon className="h-5 w-5 text-rose-300" aria-hidden="true" />
      <CountUp value={value} instant={instant} className="font-display text-4xl text-gold-soft" />
      <span className="text-sm text-mist">{label}</span>
    </div>
  )
}
