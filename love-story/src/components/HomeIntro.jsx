import { useRef, useState } from 'react'
import { motion, useScroll, useTransform, AnimatePresence } from 'framer-motion'
import { ArrowDown, Quote, X } from 'lucide-react'
import dayjs from 'dayjs'
import { useTypewriterSequence } from '../hooks/useTypewriter'
import { useUnlockSystem } from '../hooks/unlockContext'
import { useLoveStoryData } from '../hooks/loveStoryDataContext'
import { usePreferences } from '../hooks/preferencesContext'
import LoveCounter from './LoveCounter'
import { responsiveImage } from '../utils/image'
import { scrollToSection } from '../utils/scrollToSection'

const LOGO_EASTER_EGG_THRESHOLD = 5
const EASE = [0.22, 1, 0.36, 1]

// dayjs đọc 'YYYY-MM-DD' theo giờ địa phương (new Date đọc theo UTC → có thể
// lệch về hôm trước), và khớp cách trang Login hiển thị.
function formatDate(value) {
  if (!value) return ''
  const d = dayjs(value)
  return d.isValid() ? d.format('DD/MM/YYYY') : ''
}

export default function HomeIntro() {
  const { coupleInfo, loveQuotes, lockedChapterId, stories, heroBackground } = useLoveStoryData()
  const { lite } = usePreferences()
  const sectionRef = useRef(null)
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end start'] })
  const imageY = useTransform(scrollYProgress, [0, 1], ['0%', '18%'])
  const contentY = useTransform(scrollYProgress, [0, 1], ['0%', '-12%'])
  const contentOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0])

  const { completedLines, currentLine, done } = useTypewriterSequence(coupleInfo.tagline)
  const { unlock } = useUnlockSystem()
  const lockedChapter = stories.find((s) => s.id === lockedChapterId)

  const [logoClicks, setLogoClicks] = useState(0)
  const [quote, setQuote] = useState(null)

  function handleLogoClick() {
    const next = logoClicks + 1
    setLogoClicks(next)
    if (next >= LOGO_EASTER_EGG_THRESHOLD) {
      if (lockedChapter) unlock(lockedChapterId, lockedChapter.title)
      setLogoClicks(0)
    }
  }

  function revealQuote() {
    if (!loveQuotes.length) return
    let next = loveQuotes[Math.floor(Math.random() * loveQuotes.length)]
    if (loveQuotes.length > 1 && next === quote) {
      next = loveQuotes[(loveQuotes.indexOf(next) + 1) % loveQuotes.length]
    }
    setQuote(next)
  }

  const since = formatDate(coupleInfo.startDate)

  return (
    <section
      id="top"
      ref={sectionRef}
      className="grain relative isolate flex min-h-svh flex-col items-center justify-center overflow-hidden px-6 pb-24 pt-28 text-center"
    >
      <motion.div style={lite ? undefined : { y: imageY }} className="absolute inset-0 -z-10">
        {heroBackground && (
          <img
            {...responsiveImage(heroBackground, '100vw')}
            alt=""
            loading="eager"
            fetchPriority="high"
            decoding="async"
            className="animate-ken-burns h-full w-full object-cover opacity-55"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-night/70 via-night/40 to-night" />
        <div className="absolute inset-0 bg-[radial-gradient(70%_60%_at_50%_45%,transparent,color-mix(in_srgb,var(--color-night)_75%,transparent))]" />
      </motion.div>

      <motion.div
        style={lite ? undefined : { opacity: contentOpacity, y: contentY }}
        className="relative flex w-full max-w-3xl flex-col items-center"
      >
        <motion.button
          type="button"
          onClick={handleLogoClick}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: EASE }}
          className="divider-ornament min-h-11 select-none whitespace-nowrap text-[11px] font-medium uppercase tracking-[0.24em] before:!w-6 after:!w-6 sm:text-xs sm:tracking-[0.36em] sm:before:!w-12 sm:after:!w-12"
        >
          Chuyện của chúng mình
        </motion.button>

        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.15, ease: EASE }}
          className="mt-6 font-display text-[clamp(3rem,11vw,7.5rem)] font-medium leading-[0.95] tracking-tight text-blush"
        >
          <span className="block">{coupleInfo.person1}</span>
          <span className="my-1 block font-script text-[0.62em] font-normal leading-none text-gradient-rose sm:my-0">
            &amp;
          </span>
          <span className="block">{coupleInfo.person2}</span>
        </motion.h1>

        {since && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.5 }}
            className="mt-6 text-xs uppercase tracking-[0.3em] text-mist"
          >
            Bên nhau từ <span className="text-gold">{since}</span>
          </motion.p>
        )}

        <div
          className="mt-6 min-h-16 max-w-xl font-display text-xl italic leading-snug text-mist sm:text-2xl"
          aria-live="off"
        >
          {completedLines.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
          {!done && (
            <p>
              {currentLine}
              <span className="ml-0.5 inline-block w-px animate-pulse bg-rose-300 align-middle" style={{ height: '1em' }} />
            </p>
          )}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.7, ease: EASE }}
          className="mt-10 w-full"
        >
          <LoveCounter />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.9, ease: EASE }}
          className="mt-10 flex flex-wrap items-center justify-center gap-3"
        >
          <a href="#story-engine" onClick={(e) => scrollToSection(e, 'story-engine')} className="btn-primary">
            Bước vào thế giới kỷ niệm
            <ArrowDown className="h-4 w-4" aria-hidden="true" />
          </a>
          {loveQuotes.length > 0 && (
            <button type="button" onClick={revealQuote} className="btn-ghost">
              <Quote className="h-4 w-4 text-rose-300" aria-hidden="true" />
              Một lời thương
            </button>
          )}
        </motion.div>
      </motion.div>

      <AnimatePresence>
        {quote && (
          <motion.figure
            key={quote}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.35, ease: EASE }}
            className="glass absolute bottom-20 left-1/2 z-10 w-[min(92vw,26rem)] -translate-x-1/2 rounded-3xl px-6 py-5 pr-12 text-left"
            role="status"
          >
            <blockquote className="font-display text-lg italic leading-snug text-blush">“{quote}”</blockquote>
            <button
              type="button"
              onClick={() => setQuote(null)}
              aria-label="Đóng câu nói"
              className="icon-btn absolute right-1 top-1 h-10 w-10 text-mist"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </motion.figure>
        )}
      </AnimatePresence>

      <a
        href="#story-engine"
        onClick={(e) => scrollToSection(e, 'story-engine')}
        aria-label="Cuộn xuống"
        className="absolute bottom-6 left-1/2 hidden h-11 w-7 -translate-x-1/2 justify-center rounded-full border border-white/20 pt-2 sm:flex"
      >
        <span className="animate-scroll-cue h-2 w-px rounded-full bg-blush" />
      </a>
    </section>
  )
}
