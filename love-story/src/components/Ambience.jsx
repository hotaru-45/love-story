import { useMemo } from 'react'
import { usePreferences } from '../hooks/preferencesContext'
import { seasonalAmbience } from '../utils/theme'

const HEART = 'M12 21s-7.5-4.6-10-9.3C.4 8.4 2.3 4.5 6 4.5c2.1 0 3.4 1.1 4 2.2.6-1.1 1.9-2.2 4-2.2 3.7 0 5.6 3.9 4 7.2C19.5 16.4 12 21 12 21z'
const PETAL = 'M12 2c5 4 7 8.5 5.5 13.5C16.5 19 14 21.5 12 22c-2-.5-4.5-3-5.5-6.5C5 10.5 7 6 12 2z'
const LEAF = 'M20 3C10 3 4 8 4 15c0 1.6.3 3 .8 4.2L3 21l1 1 2-2c1.2.6 2.6 1 4 1 7 0 10-8 10-18zM7 18c2-4 5-7 9-10-4 2-8 5-10 9z'

// Hoa mai năm cánh, nhuỵ sẫm hơn.
function Blossom() {
  return (
    <>
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx="12" cy="6.2" rx="3.8" ry="5" fill="currentColor" transform={`rotate(${a} 12 12)`} />
      ))}
      <circle cx="12" cy="12" r="2" fill="#b45309" />
    </>
  )
}

const KINDS = {
  hearts: { shape: <path fill="currentColor" d={HEART} />, motion: 'animate-float-up -bottom-6', colors: ['var(--color-rose-400)'], size: [8, 14] },
  petals: { shape: <path fill="currentColor" d={PETAL} />, motion: 'animate-float-down -top-8', colors: ['#fbcfe8', '#f9a8d4', '#fda4af'], size: [9, 10] },
  mai: { shape: <Blossom />, motion: 'animate-float-down -top-8', colors: ['#fcd34d', '#fbbf24', '#fde68a'], size: [12, 12] },
  leaves: { shape: <path fill="currentColor" d={LEAF} />, motion: 'animate-float-down -top-8', colors: ['#f59e0b', '#ea580c', '#b45309'], size: [12, 12] },
  snow: { shape: <circle cx="12" cy="12" r="9" fill="currentColor" />, motion: 'animate-float-down -top-8', colors: ['#ffffff', '#e0f2fe'], size: [3, 6], more: 2 },
  fireflies: { motion: 'animate-firefly firefly', colors: ['#fde68a', '#d9f99d'], size: [4, 4], anywhere: true, more: 1.5 },
}

function randomItem(key, kind) {
  const duration = 16 + Math.random() * 14
  return {
    key,
    left: Math.random() * 100,
    top: 8 + Math.random() * 84,
    size: kind.size[0] + Math.random() * kind.size[1],
    duration: kind.anywhere ? duration / 2 : duration,
    delay: -Math.random() * 30,
    opacity: (kind.anywhere ? 0.45 : 0.15) + Math.random() * 0.3,
    drift: `${Math.round((Math.random() - 0.5) * 160)}px`,
    color: kind.colors[key % kind.colors.length],
  }
}

// Hiệu ứng bay nhẹ phía sau nội dung. Tắt hẳn khi chọn giảm hiệu ứng động.
export default function Ambience() {
  const { reducedMotion, performanceMode, ambience } = usePreferences()
  const name = ambience === 'season' ? seasonalAmbience() : ambience
  const kind = KINDS[name]
  const count = reducedMotion || !kind ? 0 : Math.round((performanceMode ? 6 : 12) * (kind.more || 1))
  const items = useMemo(() => (KINDS[name] ? Array.from({ length: count }, (_, i) => randomItem(i, KINDS[name])) : []), [name, count])

  if (!count) return null

  return (
    <div aria-hidden="true" data-ambience={name} className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {items.map((h) => {
        const props = {
          className: `absolute ${kind.motion}`,
          style: {
            left: `${h.left}%`,
            top: kind.anywhere ? `${h.top}%` : undefined,
            width: h.size,
            height: h.size,
            color: h.color,
            '--item-opacity': h.opacity,
            '--drift': h.drift,
            animationDuration: `${h.duration}s`,
            animationDelay: `${h.delay}s`,
          },
        }
        return kind.shape ? (
          <svg key={`${name}-${h.key}`} viewBox="0 0 24 24" {...props}>
            {kind.shape}
          </svg>
        ) : (
          <span key={`${name}-${h.key}`} {...props} />
        )
      })}
    </div>
  )
}
