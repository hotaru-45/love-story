import { useCallback, useEffect, useMemo, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import useResource from '../../hooks/useResource'
import { usePreferences } from '../../hooks/preferencesContext'
import { fetchWrapped } from '../../utils/loveStoryApi'
import InlineError from '../../components/ui/InlineError'
import useStoryPlayer from './useStoryPlayer'
import { buildSlides } from './slides'

const HOLD_MS = 200

function Player({ summary }) {
  const navigate = useNavigate()
  const { reducedMotion, lite } = usePreferences()
  const instant = reducedMotion || lite
  const slides = useMemo(() => buildSlides(summary), [summary])
  const { index, progress, setPaused, next, prev, go } = useStoryPlayer(slides.length, { auto: !reducedMotion })
  const holdRef = useRef({ timer: 0, held: false })

  const onKey = useCallback(
    (e) => {
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault()
        next()
      } else if (e.key === 'ArrowLeft') prev()
      else if (e.key === 'Escape') navigate('/home')
    },
    [next, prev, navigate],
  )
  useEffect(() => {
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onKey])

  // Chạm trái 1/3 lùi, còn lại tới; giữ lâu thì tạm dừng.
  function onPointerDown() {
    holdRef.current.held = false
    holdRef.current.timer = setTimeout(() => {
      holdRef.current.held = true
      setPaused(true)
    }, HOLD_MS)
  }
  function onPointerUp(e) {
    clearTimeout(holdRef.current.timer)
    if (holdRef.current.held) {
      setPaused(false)
      return
    }
    if (e.target.closest('a,button,[data-no-tap]')) return
    const x = e.clientX / window.innerWidth
    if (x < 1 / 3) prev()
    else next()
  }

  const slide = slides[index]

  return (
    <div
      className="relative flex min-h-svh touch-manipulation select-none flex-col bg-night text-blush"
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        clearTimeout(holdRef.current.timer)
        setPaused(false)
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(70%_50%_at_20%_15%,color-mix(in_srgb,var(--color-rose-700)_22%,transparent),transparent),radial-gradient(60%_45%_at_85%_85%,color-mix(in_srgb,var(--color-gold)_10%,transparent),transparent)]"
      />

      <div className="relative z-10 mx-auto flex w-full max-w-2xl items-center gap-3 px-4 pt-4" style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))' }}>
        <div
          className="flex flex-1 gap-1"
          role="progressbar"
          aria-label="Tiến độ câu chuyện"
          aria-valuemin={1}
          aria-valuemax={slides.length}
          aria-valuenow={index + 1}
          aria-valuetext={`Trang ${index + 1} trên ${slides.length}`}
        >
          {slides.map((s, i) => (
            <span key={s.key} className="h-1 flex-1 overflow-hidden rounded-full bg-white/15">
              <span
                className="block h-full origin-left rounded-full bg-blush"
                style={{ transform: `scaleX(${i < index ? 1 : i === index ? progress : 0})` }}
              />
            </span>
          ))}
        </div>
        <Link to="/home" aria-label="Đóng" className="icon-btn text-blush hover:bg-white/10" data-no-tap>
          <X className="h-5 w-5" aria-hidden="true" />
        </Link>
      </div>

      <main className="relative z-10 flex flex-1 items-center justify-center px-6 pb-16" aria-live="polite">
        <AnimatePresence mode="wait">
          <motion.section
            key={slide.key}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="flex w-full flex-col items-center gap-5 text-center"
          >
            {slide.render({ instant, onReplay: () => go(0) })}
          </motion.section>
        </AnimatePresence>
      </main>

      <p className="relative z-10 pb-6 text-center text-xs text-dusk" style={{ paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}>
        Chạm bên phải để tiếp · bên trái để lùi · giữ để dừng
      </p>
    </div>
  )
}

export default function WrappedPage() {
  const { data, error, reload } = useResource(fetchWrapped, { refetchOnVisible: false })

  useEffect(() => {
    const prev = document.title
    document.title = 'Một năm của mình'
    return () => {
      document.title = prev
    }
  }, [])

  if (error) {
    return (
      <div className="flex min-h-svh flex-col items-center justify-center gap-4 bg-night px-6">
        <InlineError message={error} onRetry={reload} className="max-w-md" />
        <Link to="/home" className="btn-ghost">Về trang chính</Link>
      </div>
    )
  }
  if (!data) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-night" aria-busy="true" aria-label="Đang chuẩn bị câu chuyện">
        <span className="h-10 w-10 animate-pulse rounded-full bg-rose-500/30" />
      </div>
    )
  }
  return <Player summary={data} />
}
