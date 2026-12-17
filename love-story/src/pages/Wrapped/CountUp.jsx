import { useEffect, useState } from 'react'
import { animate } from 'framer-motion'

const fmt = (n) => Math.round(n).toLocaleString('vi-VN')

// Số đếm lên trong 1.2 giây; giảm chuyển động thì hiện ngay.
export default function CountUp({ value, instant = false, className = '' }) {
  const [shown, setShown] = useState(instant ? value : 0)

  useEffect(() => {
    if (instant) {
      const t = setTimeout(() => setShown(value), 0)
      return () => clearTimeout(t)
    }
    const controls = animate(0, value, { duration: 1.2, ease: [0.22, 1, 0.36, 1], onUpdate: setShown })
    return () => controls.stop()
  }, [value, instant])

  return (
    <span className={`tabular-nums lining-nums ${className}`} aria-label={fmt(value)}>
      {fmt(shown)}
    </span>
  )
}
