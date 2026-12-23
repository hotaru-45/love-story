import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { HeartCrack } from 'lucide-react'
import { timeLeft } from './countdown'
import { usePreferences } from '../../hooks/preferencesContext'

// Nhạc nền của trò đùa (file đặt ở public/music/). Thiếu file thì im lặng, không lỗi.
const SONG_SRC = `${import.meta.env.BASE_URL}music/don-dau-vo-cung.mp3`
const SONG_VOLUME = 0.85

const pad = (n) => String(n).padStart(2, '0')

// Sợi xích kim loại: mắt tròn (nhìn thẳng) xen mắt dẹt (nhìn nghiêng).
function Chain({ id, length = 1700 }) {
  const step = 34
  const links = Array.from({ length: Math.ceil(length / step) + 1 }, (_, i) => i * step)
  return (
    <svg width={length} height="34" viewBox={`0 0 ${length} 34`} className="block" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-metal`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#9a9aa3" />
          <stop offset="45%" stopColor="#4a4a52" />
          <stop offset="100%" stopColor="#1c1c21" />
        </linearGradient>
      </defs>
      {links.map((x, i) =>
        i % 2 === 0 ? (
          <ellipse key={x} cx={x} cy="17" rx="20" ry="11" fill="none" stroke={`url(#${id}-metal)`} strokeWidth="5.5" />
        ) : (
          <rect key={x} x={x - 21} y="13.5" width="42" height="7" rx="3.5" fill={`url(#${id}-metal)`} stroke="#121216" strokeWidth="1" />
        )
      )}
    </svg>
  )
}

function Padlock() {
  return (
    <svg viewBox="0 0 64 80" className="h-20 w-16 drop-shadow-[0_10px_18px_rgba(0,0,0,0.8)]" aria-hidden="true">
      <defs>
        <linearGradient id="lock-body" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7d7d86" />
          <stop offset="50%" stopColor="#3b3b43" />
          <stop offset="100%" stopColor="#1a1a1f" />
        </linearGradient>
      </defs>
      <path d="M18 36V24a14 14 0 0 1 28 0v12" fill="none" stroke="url(#lock-body)" strokeWidth="7" strokeLinecap="round" />
      <rect x="8" y="34" width="48" height="40" rx="8" fill="url(#lock-body)" stroke="#0f0f12" strokeWidth="1.5" />
      <rect x="11" y="37" width="42" height="4" rx="2" fill="#ffffff" opacity="0.12" />
      <circle cx="32" cy="52" r="5" fill="#0b0709" />
      <path d="M30 54h4l1.5 10h-7z" fill="#0b0709" />
      <circle cx="32" cy="52" r="2" fill="#7f1d1d" />
    </svg>
  )
}

// Tro tuyết xám rơi chậm (vị trí cố định, không random khi render).
const ASH = Array.from({ length: 26 }, (_, i) => ({
  x: (i * 37) % 100,
  size: 2 + (i % 3),
  delay: (i * 0.73) % 9,
  duration: 9 + (i % 5) * 2.2,
  drift: i % 2 ? 18 : -14,
}))

function FallingAsh({ still }) {
  if (still) return null
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      {ASH.map((a, i) => (
        <motion.span
          key={i}
          className="absolute -top-4 rounded-full bg-zinc-300/50"
          style={{ left: `${a.x}%`, width: a.size, height: a.size }}
          animate={{ y: ['0vh', '108vh'], x: [0, a.drift, 0], opacity: [0, 0.8, 0.8, 0] }}
          transition={{ duration: a.duration, delay: a.delay, repeat: Infinity, ease: 'linear' }}
        />
      ))}
    </div>
  )
}

// Dây đèn Giáng sinh hỏng vắt ngang đầu màn hình: vài bóng chập chờn, một bóng tắt hẳn.
const BULBS = [
  { x: 6, y: 30, c: '#b91c1c', f: 0 },
  { x: 16, y: 44, c: '#15803d', f: 0 },
  { x: 27, y: 52, c: '#ca8a04', f: 1 },
  { x: 38, y: 55, c: '#b91c1c', f: 0 },
  { x: 50, y: 56, c: '#3f3f46', f: -1 },
  { x: 62, y: 55, c: '#15803d', f: 2 },
  { x: 73, y: 52, c: '#b91c1c', f: 0 },
  { x: 84, y: 44, c: '#ca8a04', f: 3 },
  { x: 94, y: 30, c: '#15803d', f: 0 },
]

function DeadLights({ still }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-24 sm:h-28">
      {/* Dây điện: SVG giãn theo bề ngang; bóng đèn là phần tử riêng để không bị méo */}
      <svg viewBox="0 0 100 70" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <path d="M0 18 Q50 72 100 18" fill="none" stroke="#1f1f23" strokeWidth="0.6" vectorEffect="non-scaling-stroke" />
      </svg>
      {BULBS.map((b) => (
        <span
          key={b.x}
          className="absolute -translate-x-1/2"
          style={{ left: `${b.x}%`, top: `${((b.y - 3.2) / 70) * 100}%` }}
        >
          <span className="mx-auto block h-1.5 w-1.5 rounded-[1px] bg-zinc-800" />
          <motion.span
            className="mt-px block h-3.5 w-2.5 rounded-full"
            style={{ background: b.c, boxShadow: b.f >= 0 ? `0 0 10px 2px ${b.c}` : 'none' }}
            initial={{ opacity: b.f < 0 ? 0.35 : 0.85 }}
            animate={still || b.f <= 0 ? undefined : { opacity: [0.85, 0.85, 0.15, 0.85, 0.3, 0.85, 0.85] }}
            transition={{ duration: 3.4 + b.f, delay: b.f * 0.7, repeat: Infinity, times: [0, 0.5, 0.53, 0.56, 0.6, 0.63, 1] }}
          />
        </span>
      ))}
    </div>
  )
}

// Trái tim vỡ đôi, hai nửa từ từ tách xa nhau.
const HEART = 'M24 42 L21.1 39.4 C10.8 30.1 4 23.9 4 16.4 4 10.2 8.8 5.4 15 5.4 c3.5 0 6.8 1.6 9 4.2 2.2-2.6 5.5-4.2 9-4.2 6.2 0 11 4.8 11 11 0 7.5-6.8 13.7-17.1 23 z'
const CRACK = 'M24 9.6 L21 16 L26 21 L22 27 L26.5 33 L24 42'

function BrokenHeart({ still }) {
  const half = (side) => ({
    initial: { x: 0, rotate: 0 },
    animate: { x: side * 5, y: 2, rotate: side * 9 },
    transition: still ? { duration: 0 } : { delay: 1.1, duration: 2.2, ease: [0.22, 1, 0.36, 1] },
  })
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="mx-auto h-14 w-14 overflow-visible drop-shadow-[0_0_16px_rgba(185,28,28,0.55)]">
      <defs>
        <clipPath id="heart-left"><path d={`M0 0 H24 ${CRACK.replace('M24 9.6 ', 'L24 9.6 ')} L24 48 H0 Z`} /></clipPath>
        <clipPath id="heart-right"><path d={`M48 0 H24 ${CRACK.replace('M24 9.6 ', 'L24 9.6 ')} L24 48 H48 Z`} /></clipPath>
        <linearGradient id="heart-dead" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#991b1b" />
          <stop offset="100%" stopColor="#3f0a0a" />
        </linearGradient>
      </defs>
      <motion.g style={{ originX: '24px', originY: '42px' }} {...half(-1)}>
        <path d={HEART} fill="url(#heart-dead)" clipPath="url(#heart-left)" />
      </motion.g>
      <motion.g style={{ originX: '24px', originY: '42px' }} {...half(1)}>
        <path d={HEART} fill="url(#heart-dead)" clipPath="url(#heart-right)" />
      </motion.g>
    </svg>
  )
}

// Ô số: số cũ trượt lên, số mới trượt vào; chữ đỏ phát sáng.
function Unit({ value, label }) {
  const text = pad(value)
  return (
    <div className="flex min-w-[4.75rem] flex-col items-center rounded-xl border border-red-900/60 bg-black/50 px-3 pb-2.5 pt-3 shadow-[inset_0_0_18px_rgba(127,29,29,0.45)]">
      <span className="relative block h-10 w-full overflow-hidden">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span
            key={text}
            className="absolute inset-0 block text-center font-display text-4xl leading-10 tabular-nums text-red-400 [text-shadow:0_0_14px_rgba(239,68,68,0.75)]"
            initial={{ y: '100%', opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '-100%', opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            {text}
          </motion.span>
        </AnimatePresence>
      </span>
      <span className="mt-1.5 text-xs uppercase tracking-[0.2em] text-zinc-400">{label}</span>
    </div>
  )
}

export default function ClosingNotice() {
  const [now, setNow] = useState(() => Date.now())
  const [dismissed, setDismissed] = useState(false)
  const buttonRef = useRef(null)
  const still = useReducedMotion()
  const left = timeLeft(now)
  const show = !dismissed && left.active
  const { music } = usePreferences()
  const audioRef = useRef(null)
  const [withSong] = useState(() => timeLeft(Date.now()).active)

  // Nhạc: thử phát ngay; trình duyệt chặn tự phát có tiếng thì phát ở cú chạm /
  // phím đầu tiên. Nhạc lớn dần và chạy tiếp cả sau khi tắt thông báo.
  useEffect(() => {
    const audio = audioRef.current
    if (!audio || !withSong || !music) return
    let fade
    const events = ['pointerdown', 'touchstart', 'keydown']
    const stopListening = () => events.forEach((e) => window.removeEventListener(e, start, true))
    function fadeIn() {
      clearInterval(fade)
      fade = setInterval(() => {
        audio.volume = Math.min(SONG_VOLUME, audio.volume + 0.05)
        if (audio.volume >= SONG_VOLUME) clearInterval(fade)
      }, 120)
    }
    function start() {
      if (!audio.paused) return
      audio
        .play()
        .then(() => {
          stopListening()
          fadeIn()
        })
        .catch(() => {})
    }
    audio.volume = 0
    events.forEach((e) => window.addEventListener(e, start, true))
    start()
    return () => {
      stopListening()
      clearInterval(fade)
      audio.pause()
    }
  }, [withSong, music])

  // Đồng hồ chạy từng giây khi hộp đang mở.
  useEffect(() => {
    if (!show) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [show])

  // Hộp thoại: focus vào nút, giữ Tab trong hộp, Esc đóng, khoá cuộn nền,
  // đóng xong trả focus về chỗ cũ.
  useEffect(() => {
    if (!show) return
    const previous = document.activeElement
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const focus = setTimeout(() => buttonRef.current?.focus(), 400)
    const onKey = (e) => {
      if (e.key === 'Escape') setDismissed(true)
      if (e.key === 'Tab') {
        e.preventDefault()
        buttonRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(focus)
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      if (previous instanceof HTMLElement) previous.focus()
    }
  }, [show])

  // Hiệu ứng lặp chỉ chạy khi không bật giảm chuyển động. Chập chờn: một lần
  // mỗi ~4 giây (an toàn, không chớp liên tục).
  const loop = (animate, transition) => (still ? {} : { animate, transition: { repeat: Infinity, ...transition } })

  return (
    <>
      {withSong && music && <audio ref={audioRef} src={SONG_SRC} preload="auto" playsInline />}
      <AnimatePresence>
        {show && (
          <motion.div
            className="fixed inset-0 z-[2000] flex flex-col items-center overflow-y-auto overflow-x-hidden bg-[#050304]/95 px-5 pb-10 pt-24"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.25 } }}
          >
            {/* Viền đỏ máu tối dần ra mép */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(69,10,10,0.55)_75%,rgba(0,0,0,0.95)_100%)]"
            />
            {/* Sương mù trôi chậm */}
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute -left-1/4 top-1/4 h-72 w-[150%] rounded-full bg-zinc-500/10 blur-3xl"
              {...loop({ x: ['-8%', '8%', '-8%'] }, { duration: 18, ease: 'easeInOut' })}
            />
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute -left-1/4 bottom-[12%] h-60 w-[150%] rounded-full bg-red-950/30 blur-3xl"
              {...loop({ x: ['6%', '-6%', '6%'] }, { duration: 22, ease: 'easeInOut' })}
            />

            <DeadLights still={still} />
            <FallingAsh still={still} />

            <div className="relative my-auto w-full max-w-sm">
              {/* Hai sợi xích bắt chéo sau tấm thẻ */}
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <motion.div
                  className="absolute"
                  style={{ rotate: 32 }}
                  {...loop({ rotate: [31.4, 32.6, 31.4] }, { duration: 5, ease: 'easeInOut' })}
                >
                  <Chain id="chain-a" />
                </motion.div>
                <motion.div
                  className="absolute"
                  style={{ rotate: -32 }}
                  {...loop({ rotate: [-32.6, -31.4, -32.6] }, { duration: 6, ease: 'easeInOut' })}
                >
                  <Chain id="chain-b" />
                </motion.div>
              </div>

              {/* Hai sợi xích từ ổ khoá kéo chéo lên hai góc màn hình: cả trang bị treo và khoá */}
              <div aria-hidden="true" className="pointer-events-none absolute -top-10 left-1/2 z-[15]">
                {[
                  { id: 'chain-l', angle: -146, sway: [-146.8, -145.2, -146.8], d: 4.6 },
                  { id: 'chain-r', angle: -34, sway: [-33.2, -34.8, -33.2], d: 5.2 },
                ].map((c) => (
                  <motion.div
                    key={c.id}
                    className="absolute left-0 top-0 -translate-y-1/2 scale-[0.72]"
                    style={{ rotate: c.angle, transformOrigin: '0% 50%' }}
                    {...loop({ rotate: c.sway }, { duration: c.d, ease: 'easeInOut' })}
                  >
                    <Chain id={c.id} length={720} />
                  </motion.div>
                ))}
              </div>

              {/* Ổ khoá treo trên mép thẻ */}
              <motion.div
                aria-hidden="true"
                className="absolute -top-12 left-1/2 z-20 -ml-8 origin-top"
                initial={{ y: -40, opacity: 0 }}
                animate={still ? { y: 0, opacity: 1 } : { y: 0, opacity: 1, rotate: [0, -7, 6, -4, 3, 0] }}
                transition={{ y: { type: 'spring', stiffness: 260, damping: 14, delay: 0.35 }, opacity: { delay: 0.35 }, rotate: { delay: 0.6, duration: 2.6, ease: 'easeOut' } }}
              >
                <Padlock />
              </motion.div>

              <motion.div
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="closing-title"
                aria-describedby="closing-desc"
                className="relative z-10 overflow-hidden rounded-[1.75rem] border border-red-950/80 bg-[#0b0709]/72 px-6 pb-6 pt-12 text-center shadow-[0_0_80px_-20px_rgba(127,29,29,0.8),inset_0_1px_0_rgba(255,255,255,0.04)] backdrop-blur-md"
                initial={{ opacity: 0, y: 24, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1, transition: { delay: 0.1, duration: 0.5, ease: [0.22, 1, 0.36, 1] } }}
                exit={{ opacity: 0, y: 12, transition: { duration: 0.18 } }}
              >
                <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-red-700 to-transparent" />

                <BrokenHeart still={still} />
                <p className="mt-3 text-[0.7rem] font-medium uppercase tracking-[0.32em] text-red-500/90">Đêm Giáng sinh cuối cùng</p>

                <motion.h2
                  id="closing-title"
                  className="mt-3 font-display text-[1.65rem] leading-snug text-zinc-100 [text-shadow:2px_0_0_rgba(185,28,28,0.55),-1px_0_0_rgba(56,189,248,0.12)]"
                  {...loop({ opacity: [1, 1, 1, 0.35, 1, 0.7, 1, 1] }, { duration: 4.2, times: [0, 0.6, 0.66, 0.68, 0.7, 0.72, 0.74, 1] })}
                >
                  Câu chuyện của chúng mình sẽ khép lại mãi mãi
                </motion.h2>

                <div className="mt-5 flex justify-center gap-2" aria-hidden="true">
                  <Unit value={left.h} label="giờ" />
                  <Unit value={left.m} label="phút" />
                  <Unit value={left.s} label="giây" />
                </div>
                <p className="sr-only">
                  Còn {left.h} giờ {left.m} phút.
                </p>

                <p id="closing-desc" className="mt-5 text-sm leading-relaxed text-zinc-400">
                  Khi chuông nửa đêm Giáng sinh điểm, trang web này bị khoá vĩnh viễn. Mọi kỷ niệm, thư từ, hình ảnh… và cả tình
                  yêu này sẽ bị niêm phong. Không ai mở lại được nữa.
                </p>

                <button
                  ref={buttonRef}
                  type="button"
                  onClick={() => setDismissed(true)}
                  className="mt-6 inline-flex min-h-11 w-full items-center justify-center rounded-full border border-red-900/70 bg-red-950/40 px-5 text-sm font-medium text-zinc-200 transition-colors duration-200 hover:bg-red-900/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500"
                >
                  Mình đã hiểu
                </button>

                <motion.p
                  className="mt-6 flex items-center justify-center gap-2 font-script text-[1.7rem] leading-tight text-red-300/90"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 2.6, duration: 1.4, ease: 'easeOut' }}
                >
                  Chúc em hạnh phúc. Anh đi nhé
                  <HeartCrack className="h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
                </motion.p>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
