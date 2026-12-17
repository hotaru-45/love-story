import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Mic, Pause, X } from 'lucide-react'
import { getMood } from '../data/moodMeta'
import MoodChip from './ui/MoodChip'
import { useUnlockSystem } from '../hooks/unlockContext'
import VoicePlayer from './voice/VoicePlayer'

const VOICE_NOTE_DURATION = 4500
const EASE = [0.22, 1, 0.36, 1]

function VoiceNoteButton({ active, onToggle }) {
  return (
    <button type="button" onClick={onToggle} aria-pressed={active} className="btn-ghost self-start">
      {active ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Mic className="h-4 w-4" aria-hidden="true" />}
      <span>{active ? 'Đang nghe ghi âm…' : 'Nghe đoạn ghi âm'}</span>
      <span className="flex h-4 items-end gap-0.5" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((bar) => (
          <span
            key={bar}
            className={`h-full w-0.5 rounded-full bg-rose-300 ${active ? 'waveform-bar' : 'scale-y-[0.3] origin-bottom'}`}
            style={active ? { animationDelay: `${bar * 0.1}s` } : undefined}
          />
        ))}
      </span>
    </button>
  )
}

export default function StoryViewer({ stories, index, onClose, onChangeIndex }) {
  const [activeVoiceId, setActiveVoiceId] = useState(null)
  const [direction, setDirection] = useState(0)
  const { isUnlocked } = useUnlockSystem()
  const story = stories[index]
  const theme = getMood(story.mood)
  const voiceActive = activeVoiceId === story.id

  // Chương bí mật chưa mở thì không được đọc qua viewer (nút, phím, vuốt, tab).
  const canView = useCallback((i) => Boolean(stories[i]) && (!stories[i].locked || isUnlocked(stories[i].id)), [stories, isUnlocked])
  const findViewable = useCallback(
    (from, step) => {
      for (let i = from + step; i >= 0 && i < stories.length; i += step) if (canView(i)) return i
      return -1
    },
    [stories.length, canView],
  )
  const nextIndex = findViewable(index, 1)
  const prevIndex = findViewable(index, -1)

  const goNext = useCallback(() => {
    if (nextIndex !== -1) {
      setDirection(1)
      onChangeIndex(nextIndex)
    }
  }, [nextIndex, onChangeIndex])

  const goPrev = useCallback(() => {
    if (prevIndex !== -1) {
      setDirection(-1)
      onChangeIndex(prevIndex)
    }
  }, [prevIndex, onChangeIndex])

  // Bị mở thẳng vào chương khoá (link cũ, dữ liệu đổi) thì đóng luôn.
  useEffect(() => {
    if (!canView(index)) onClose()
  }, [index, canView, onClose])

  useEffect(() => {
    if (!voiceActive) return
    const id = setTimeout(() => setActiveVoiceId(null), VOICE_NOTE_DURATION)
    return () => clearTimeout(id)
  }, [voiceActive])

  // Tải trước ảnh chương kế bên để chuyển trang không bị nháy.
  useEffect(() => {
    ;[stories[index - 1]?.image, stories[index + 1]?.image].forEach((src) => {
      if (!src) return
      const img = new Image()
      img.src = src
    })
  }, [index, stories])

  useEffect(() => {
    function handleKey(e) {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') goNext()
      if (e.key === 'ArrowLeft') goPrev()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose, goNext, goPrev])

  // Khoá cuộn trang nền khi đang đọc.
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="story-viewer-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-night/90 p-3 backdrop-blur-md sm:p-6"
      onClick={onClose}
    >
      <div className="flex w-full max-w-xl flex-col gap-3" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3">
          <div className="flex flex-1 gap-1.5" role="tablist" aria-label="Các chương">
            {stories.map((s, i) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={canView(i) ? `Chương ${i + 1}` : `Chương ${i + 1} (đang khoá)`}
                disabled={!canView(i)}
                onClick={() => {
                  setDirection(i > index ? 1 : -1)
                  onChangeIndex(i)
                }}
                className="group flex h-6 flex-1 items-center disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span
                  className={`h-1 w-full rounded-full transition-colors duration-300 ${
                    i <= index ? 'bg-blush' : 'bg-white/20 group-hover:bg-white/35'
                  }`}
                />
              </button>
            ))}
          </div>
          <button type="button" onClick={onClose} aria-label="Đóng" className="icon-btn glass">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <AnimatePresence mode="wait" custom={direction} initial={false}>
          <motion.article
            key={story.id}
            custom={direction}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.35}
            onDragEnd={(_, info) => {
              if (info.offset.x < -80) goNext()
              else if (info.offset.x > 80) goPrev()
            }}
            variants={{
              enter: (d) => ({ opacity: 0, x: d * 40 }),
              center: { opacity: 1, x: 0 },
              exit: (d) => ({ opacity: 0, x: d * -40 }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.3, ease: EASE }}
            className="flex max-h-[78svh] flex-col overflow-hidden rounded-[2rem] bg-plum-900 ring-1 ring-white/10"
          >
            <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden">
              {story.image ? (
                <img src={story.image} alt={story.title} draggable={false} className="h-full w-full object-cover" />
              ) : (
                <div className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${theme.gradient}`}>
                  <theme.Icon className="h-16 w-16 text-white/80" strokeWidth={1.25} aria-hidden="true" />
                </div>
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-plum-900 via-transparent to-transparent" />
            </div>

            <div className="-mt-10 flex flex-1 flex-col gap-4 overflow-y-auto px-6 pb-7 sm:px-8">
              <div className="relative flex flex-wrap items-center gap-3">
                <MoodChip mood={story.mood} />
                {story.date && <span className="text-sm text-mist">{story.date}</span>}
              </div>
              <h2 id="story-viewer-title" className="font-display text-3xl font-medium leading-tight text-blush sm:text-4xl">
                {story.title}
              </h2>
              <p className="whitespace-pre-line text-[15px] leading-relaxed text-mist sm:text-base">{story.content}</p>

              {story.voiceUrl ? (
                <VoicePlayer key={story.id} src={story.voiceUrl} label="Giọng nói" className="self-stretch sm:self-start sm:min-w-[22rem]" />
              ) : story.hasVoiceNote && (
                <VoiceNoteButton
                  active={voiceActive}
                  onToggle={() => setActiveVoiceId(voiceActive ? null : story.id)}
                />
              )}
            </div>
          </motion.article>
        </AnimatePresence>

        <div className="flex items-center justify-between">
          <button type="button" onClick={goPrev} disabled={prevIndex === -1} className="btn-ghost">
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            Trước
          </button>
          <span className="text-sm tabular-nums text-mist" aria-live="polite">
            {index + 1} / {stories.length}
          </span>
          <button type="button" onClick={goNext} disabled={nextIndex === -1} className="btn-ghost">
            Tiếp
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </motion.div>
  )
}
