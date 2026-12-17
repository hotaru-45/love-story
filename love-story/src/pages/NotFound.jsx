import { useEffect, useMemo } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, Heart, House } from 'lucide-react'
import { isAuthenticated } from '../utils/auth'

// Vị trí cố định (không random khi render) cho các vì sao lấp lánh.
const STARS = [
  { x: 8, y: 14, s: 3, d: 0 },
  { x: 22, y: 72, s: 2, d: 1.2 },
  { x: 35, y: 8, s: 2, d: 0.6 },
  { x: 64, y: 18, s: 3, d: 1.8 },
  { x: 78, y: 64, s: 2, d: 0.3 },
  { x: 90, y: 30, s: 3, d: 1.4 },
  { x: 14, y: 44, s: 2, d: 2.1 },
  { x: 52, y: 88, s: 2, d: 0.9 },
  { x: 86, y: 86, s: 3, d: 2.4 },
]

const rise = {
  hidden: { opacity: 0, y: 16 },
  show: (i = 0) => ({ opacity: 1, y: 0, transition: { delay: 0.15 + i * 0.1, duration: 0.5, ease: [0.22, 1, 0.36, 1] } }),
}

function BeatingHeart() {
  return (
    <motion.svg
      viewBox="0 0 24 24"
      className="mx-1 h-[0.82em] w-[0.82em] drop-shadow-[0_12px_30px_rgba(225,29,72,0.45)] sm:mx-2"
      aria-hidden="true"
      animate={{ scale: [1, 1.1, 1, 1.06, 1] }}
      transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 0.6, ease: 'easeInOut' }}
    >
      <defs>
        <linearGradient id="nf-heart" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fb7185" />
          <stop offset="55%" stopColor="#e11d48" />
          <stop offset="100%" stopColor="#9f1239" />
        </linearGradient>
      </defs>
      <path
        fill="url(#nf-heart)"
        d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
      />
      <path fill="#fff" fillOpacity="0.35" d="M7.2 6.2c-1.3.3-2.2 1.4-2.3 2.7-.05.5.7.6.8.1.12-.9.75-1.6 1.7-1.85.48-.12.3-1.08-.2-.95z" />
    </motion.svg>
  )
}

function LostLetter() {
  return (
    <motion.div
      aria-hidden="true"
      className="mx-auto mb-2 w-fit"
      animate={{ y: [0, -10, 0], rotate: [-6, 4, -6] }}
      transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
    >
      <svg viewBox="0 -8 74 56" className="h-14 w-[4.6rem]">
        <rect x="2" y="6" width="60" height="40" rx="6" fill="var(--color-paper)" />
        <path d="M4 10l28 20 28-20" fill="none" stroke="#e8d9c4" strokeWidth="3" strokeLinejoin="round" />
        <circle cx="32" cy="30" r="6" fill="#e11d48" />
        <path d="M32 33.2l-.7-.6c-2.4-2.2-4-3.6-4-5.3 0-1.4 1.1-2.5 2.5-2.5.8 0 1.6.4 2.2 1 .5-.6 1.4-1 2.2-1 1.4 0 2.5 1.1 2.5 2.5 0 1.7-1.6 3.1-4 5.3l-.7.6z" fill="#fff" />
        <text x="60" y="6" fontSize="16" fontWeight="700" fill="var(--color-gold)" fontFamily="serif">?</text>
      </svg>
    </motion.div>
  )
}

export default function NotFound() {
  const navigate = useNavigate()
  const location = useLocation()
  const home = isAuthenticated() ? '/home' : '/'
  const canGoBack = typeof window !== 'undefined' && window.history.length > 1

  // Đường dẫn bị lạc: từ 404.html (?tu=) hoặc chính route hash hiện tại.
  const lostPath = useMemo(() => {
    const fromPages = new URLSearchParams(location.search).get('tu')
    return fromPages || location.pathname
  }, [location.pathname, location.search])

  useEffect(() => {
    const previous = document.title
    document.title = 'Lạc đường mất rồi · Chuyện Tình Của Chúng Mình'
    return () => {
      document.title = previous
    }
  }, [])

  return (
    <main className="relative flex min-h-svh items-center justify-center overflow-hidden bg-night px-6 py-16 text-blush">
      {/* Quầng sáng nền */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/3 h-[34rem] w-[34rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(225,29,72,0.22),rgba(46,32,53,0.35)_45%,transparent_70%)] blur-2xl"
      />

      {/* Sao lấp lánh */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {STARS.map((star) => (
          <motion.span
            key={`${star.x}-${star.y}`}
            className="absolute rounded-full bg-gold-soft"
            style={{ left: `${star.x}%`, top: `${star.y}%`, width: star.s, height: star.s }}
            initial={{ opacity: 0.25 }}
            animate={{ opacity: [0.25, 1, 0.25], scale: [1, 1.6, 1] }}
            transition={{ duration: 2.8, repeat: Infinity, delay: star.d, ease: 'easeInOut' }}
          />
        ))}
      </div>

      <div className="relative z-10 w-full max-w-md text-center">
        <motion.div variants={rise} initial="hidden" animate="show" custom={0}>
          <LostLetter />
        </motion.div>

        <motion.p
          variants={rise}
          initial="hidden"
          animate="show"
          custom={1}
          className="flex items-center justify-center font-display text-[6.5rem] leading-none text-blush sm:text-[8rem]"
          aria-label="404"
        >
          <span aria-hidden="true">4</span>
          <BeatingHeart />
          <span aria-hidden="true">4</span>
        </motion.p>

        <motion.h1 variants={rise} initial="hidden" animate="show" custom={2} className="mt-4 font-display text-3xl text-blush">
          Ơ, lạc đường mất rồi
        </motion.h1>

        <motion.p variants={rise} initial="hidden" animate="show" custom={3} className="mx-auto mt-3 max-w-sm text-base leading-relaxed text-mist">
          Trang này không có trong câu chuyện của tụi mình. Có thể đường dẫn bị gõ nhầm, hoặc trang đã dọn sang chỗ khác rồi.
        </motion.p>

        {lostPath && lostPath !== '/' && (
          <motion.p
            variants={rise}
            initial="hidden"
            animate="show"
            custom={3.5}
            className="mx-auto mt-4 w-fit max-w-full truncate rounded-full border border-white/10 bg-white/5 px-4 py-1.5 font-mono text-xs text-dusk"
            title={lostPath}
          >
            Không tìm thấy: {lostPath}
          </motion.p>
        )}

        <motion.div
          variants={rise}
          initial="hidden"
          animate="show"
          custom={4}
          className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row"
        >
          <Link to={home} replace className="btn-primary w-full sm:w-auto">
            <House className="h-4 w-4" aria-hidden="true" />
            Về nhà mình
          </Link>
          {canGoBack && (
            <button type="button" onClick={() => navigate(-1)} className="btn-ghost w-full sm:w-auto">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Quay lại
            </button>
          )}
        </motion.div>

        <motion.p
          variants={rise}
          initial="hidden"
          animate="show"
          custom={5}
          className="mt-10 flex items-center justify-center gap-2 font-script text-2xl text-gold"
        >
          Đường nào rồi cũng dẫn về nhau
          <Heart className="h-4 w-4 fill-current" aria-hidden="true" />
        </motion.p>
      </div>
    </main>
  )
}
