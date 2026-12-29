import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, animate, motion } from 'framer-motion'
import { Heart, X } from 'lucide-react'
import { useDaily } from '../hooks/dailyContext'
import { useLoveStoryData } from '../hooks/loveStoryDataContext'
import { usePreferences } from '../hooks/preferencesContext'
import Portal from './ui/Portal'

const EASE = [0.22, 1, 0.36, 1]

// Giả ngẫu nhiên tất định (render phải "thuần") — mỗi tim một bộ số riêng.
function rand(i, k) {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453
  return x - Math.floor(x)
}

// Mưa tim: vị trí/tốc độ trông ngẫu nhiên nhưng cố định giữa các lần render.
function HeartRain({ count = 36 }) {
  const hearts = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        left: rand(i, 1) * 100,
        size: 10 + rand(i, 2) * 26,
        delay: rand(i, 3) * 2.5,
        duration: 4 + rand(i, 4) * 4,
        drift: (rand(i, 5) - 0.5) * 120,
        color: ['rose-400', 'rose-500', 'gold', 'rose-200'].map((c) => `var(--color-${c})`)[i % 4],
      })),
    [count],
  )
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {hearts.map((h) => (
        <motion.span
          key={h.id}
          className="absolute -top-10"
          style={{ left: `${h.left}%`, color: h.color }}
          initial={{ y: -40, x: 0, opacity: 0, rotate: 0 }}
          animate={{ y: '110vh', x: h.drift, opacity: [0, 1, 1, 0], rotate: h.drift / 3 }}
          transition={{ duration: h.duration, delay: h.delay, repeat: Infinity, ease: 'linear' }}
        >
          <Heart style={{ width: h.size, height: h.size }} fill="currentColor" strokeWidth={0} />
        </motion.span>
      ))}
    </div>
  )
}

function CountUp({ to, run }) {
  const [value, setValue] = useState(0)
  useEffect(() => {
    if (!run) return
    const controls = animate(0, to, { duration: 2.2, ease: EASE, onUpdate: (v) => setValue(Math.round(v)) })
    return () => controls.stop()
  }, [to, run])
  return <>{value}</>
}

export default function YearCelebration({ open, onClose, preview = false }) {
  const { status, notes } = useDaily()
  const { coupleInfo, stories, galleryPhotos } = useLoveStoryData()
  const { reducedMotion } = usePreferences()

  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])

  const target = status?.target_days || 365
  const stats = [
    { label: 'ngày trọn vẹn', value: preview ? target : status?.full_days ?? 0 },
    { label: 'ngày chuỗi dài nhất', value: preview ? target : status?.best_streak ?? 0 },
    { label: 'chương kỷ niệm', value: stories.length },
    { label: 'note gửi nhau', value: notes.length },
    { label: 'tấm ảnh', value: galleryPhotos.length },
  ]

  return (
    <Portal>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="year-celebration-title"
            className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-night/95 px-5 py-10 backdrop-blur-md"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_50%_at_50%_40%,color-mix(in_srgb,var(--color-rose-600)_25%,transparent),transparent),radial-gradient(40%_40%_at_50%_80%,color-mix(in_srgb,var(--color-gold)_15%,transparent),transparent)]"
            />
            {!reducedMotion && <HeartRain />}

            <button type="button" onClick={onClose} aria-label="Đóng" className="icon-btn glass absolute right-4 top-4 z-10">
              <X className="h-5 w-5" aria-hidden="true" />
            </button>

            <motion.div
              initial={{ opacity: 0, y: 30, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.9, delay: 0.2, ease: EASE }}
              className="relative w-full max-w-2xl text-center"
            >
              {preview && (
                <p className="mb-4 inline-block rounded-full border border-gold/40 px-3 py-1 text-xs text-gold">
                  Bản xem trước — mở thật khi đủ {target} ngày
                </p>
              )}
              <p className="divider-ornament justify-center text-xs uppercase tracking-[0.32em]">Kỷ niệm</p>
              <h2
                id="year-celebration-title"
                className="mt-4 font-display text-[clamp(4.5rem,18vw,9rem)] font-medium lining-nums leading-none text-gradient-rose"
              >
                <CountUp to={target} run={open} />
              </h2>
              <p className="font-display text-3xl text-blush sm:text-4xl">ngày bên nhau</p>
              <p className="mt-3 font-script text-4xl text-gold-soft sm:text-5xl">
                {coupleInfo.person1} &amp; {coupleInfo.person2}
              </p>

              <ul className="mx-auto mt-10 grid max-w-xl grid-cols-2 gap-3 sm:grid-cols-5">
                {stats.map((s, i) => (
                  <motion.li
                    key={s.label}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1 + i * 0.12, duration: 0.5 }}
                    className={`surface rounded-2xl px-3 py-4 ${i === 4 ? 'col-span-2 sm:col-span-1' : ''}`}
                  >
                    <p className="font-display text-3xl lining-nums text-blush">{s.value}</p>
                    <p className="mt-1 text-xs leading-tight text-mist">{s.label}</p>
                  </motion.li>
                ))}
              </ul>

              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1.9, duration: 0.8 }}
                className="mx-auto mt-10 max-w-lg font-display text-xl italic leading-relaxed text-mist"
              >
                Ba trăm sáu mươi lăm lần cùng nói “hôm nay mình vẫn ở đây”. Cảm ơn vì đã chọn nhau mỗi ngày —
                và hẹn thêm thật nhiều năm nữa.
              </motion.p>

              <motion.button
                type="button"
                onClick={onClose}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 2.3 }}
                className="btn-primary mt-10 px-8 py-3.5 text-base"
              >
                <Heart className="h-4 w-4" fill="currentColor" aria-hidden="true" />
                Cất kỷ niệm này
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Portal>
  )
}
