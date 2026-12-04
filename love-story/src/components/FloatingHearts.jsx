import { useMemo } from 'react'
import { usePreferences } from '../hooks/preferencesContext'

function randomHeart(seed) {
  return {
    left: Math.random() * 100,
    size: 8 + Math.random() * 14,
    duration: 16 + Math.random() * 14,
    delay: -Math.random() * 30,
    opacity: 0.12 + Math.random() * 0.22,
    key: seed,
  }
}

// Tim bay nhẹ phía sau nội dung. Tắt hẳn khi người dùng chọn giảm hiệu ứng.
export default function FloatingHearts() {
  const { reducedMotion, performanceMode } = usePreferences()
  const count = reducedMotion ? 0 : performanceMode ? 5 : 10

  const hearts = useMemo(() => Array.from({ length: count }, (_, i) => randomHeart(i)), [count])

  if (!count) return null

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {hearts.map((h) => (
        <svg
          key={h.key}
          viewBox="0 0 24 24"
          className="animate-float-up absolute -bottom-6 text-rose-400 will-change-transform"
          style={{
            left: `${h.left}%`,
            width: h.size,
            height: h.size,
            '--heart-opacity': h.opacity,
            animationDuration: `${h.duration}s`,
            animationDelay: `${h.delay}s`,
          }}
        >
          <path
            fill="currentColor"
            d="M12 21s-7.5-4.6-10-9.3C.4 8.4 2.3 4.5 6 4.5c2.1 0 3.4 1.1 4 2.2.6-1.1 1.9-2.2 4-2.2 3.7 0 5.6 3.9 4 7.2C19.5 16.4 12 21 12 21z"
          />
        </svg>
      ))}
    </div>
  )
}
