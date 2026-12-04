import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { BookOpen, NotebookPen, X, ZoomIn, ZoomOut } from 'lucide-react'
import { getMood } from '../data/moodMeta'
import { useLocalStorage } from '../hooks/useLocalStorage'

const EMOTION_LABELS = ['Buồn', 'Bình thường', 'Vui', 'Rất vui', 'Hạnh phúc']
const EASE = [0.22, 1, 0.36, 1]

export default function MemoryViewer({ story, onClose }) {
  const [zoomed, setZoomed] = useState(false)
  const [showStory, setShowStory] = useState(false)
  const [draftNote, setDraftNote] = useState('')
  const [notesByStory, setNotesByStory] = useLocalStorage('love-story-notes', {})
  const [emotionByStory, setEmotionByStory] = useLocalStorage('love-story-emotions', {})
  const theme = getMood(story.mood)
  const notes = notesByStory[story.id] || []
  const emotion = emotionByStory[story.id] ?? 50
  const emotionLabel = EMOTION_LABELS[Math.min(4, Math.floor(emotion / 20))]

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  function saveNote(e) {
    e.preventDefault()
    if (!draftNote.trim()) return
    setNotesByStory((prev) => ({
      ...prev,
      [story.id]: [...(prev[story.id] || []), draftNote.trim()],
    }))
    setDraftNote('')
  }

  function removeNote(index) {
    setNotesByStory((prev) => ({
      ...prev,
      [story.id]: (prev[story.id] || []).filter((_, i) => i !== index),
    }))
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="memory-viewer-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-night/85 backdrop-blur-md sm:items-center sm:p-6"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 30, opacity: 0 }}
        transition={{ duration: 0.35, ease: EASE }}
        className="flex max-h-[92svh] w-full max-w-lg flex-col overflow-hidden rounded-t-[2rem] bg-plum-900 ring-1 ring-white/10 sm:rounded-[2rem]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden">
          <motion.div
            animate={{ scale: zoomed ? 2 : 1 }}
            drag={zoomed}
            dragConstraints={{ left: -160, right: 160, top: -120, bottom: 120 }}
            dragElastic={0.15}
            transition={{ duration: 0.35, ease: EASE }}
            onDoubleClick={() => setZoomed((z) => !z)}
            className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${theme.gradient} ${
              zoomed ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in'
            }`}
          >
            {story.image ? (
              <img src={story.image} alt={story.title} draggable={false} className="h-full w-full object-cover" />
            ) : (
              <theme.Icon className="h-16 w-16 text-white/80" strokeWidth={1.25} aria-hidden="true" />
            )}
          </motion.div>

          <div className="absolute right-3 top-3 flex gap-2">
            <button
              type="button"
              onClick={() => setZoomed((z) => !z)}
              aria-label={zoomed ? 'Thu nhỏ ảnh' : 'Phóng to ảnh'}
              className="icon-btn glass"
            >
              {zoomed ? <ZoomOut className="h-4 w-4" aria-hidden="true" /> : <ZoomIn className="h-4 w-4" aria-hidden="true" />}
            </button>
            <button type="button" onClick={onClose} aria-label="Đóng" className="icon-btn glass">
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <AnimatePresence>
            {showStory && (
              <motion.div
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ duration: 0.35, ease: EASE }}
                className="absolute inset-x-0 bottom-0 max-h-full overflow-y-auto bg-night/85 p-5 text-[15px] leading-relaxed text-blush backdrop-blur-md"
              >
                {story.content}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="flex flex-1 flex-col gap-6 overflow-y-auto p-6">
          <div>
            <p className="text-xs uppercase tracking-[0.24em] text-gold">{story.date}</p>
            <h3 id="memory-viewer-title" className="mt-1 font-display text-3xl leading-tight text-blush">
              {story.title}
            </h3>
            <button
              type="button"
              onClick={() => setShowStory((s) => !s)}
              aria-expanded={showStory}
              className="btn-ghost mt-4"
            >
              <BookOpen className="h-4 w-4 text-rose-300" aria-hidden="true" />
              {showStory ? 'Ẩn câu chuyện' : 'Chuyện gì đã xảy ra hôm đó?'}
            </button>
          </div>

          <div>
            <label htmlFor="emotion-range" className="flex items-center justify-between text-sm text-mist">
              <span>Ký ức này khiến bạn thấy…</span>
              <span className="font-medium text-rose-200">{emotionLabel}</span>
            </label>
            <input
              id="emotion-range"
              type="range"
              min={0}
              max={100}
              value={emotion}
              aria-valuetext={emotionLabel}
              onChange={(e) => setEmotionByStory((prev) => ({ ...prev, [story.id]: Number(e.target.value) }))}
              className="mt-3 h-11 w-full cursor-pointer accent-rose-500"
            />
          </div>

          <div>
            <p className="flex items-center gap-2 text-sm text-mist">
              <NotebookPen className="h-4 w-4 text-gold" aria-hidden="true" />
              Ghi chú của bạn <span className="text-dusk">(lưu trên máy này)</span>
            </p>
            {notes.length > 0 && (
              <ul className="mt-3 flex flex-col gap-2">
                {notes.map((note, i) => (
                  <li
                    key={i}
                    className="group flex items-start justify-between gap-2 rounded-2xl bg-white/5 py-2.5 pl-4 pr-1 text-[15px] text-blush"
                  >
                    <span className="py-1">{note}</span>
                    <button
                      type="button"
                      onClick={() => removeNote(i)}
                      aria-label="Xoá ghi chú"
                      className="icon-btn h-9 w-9 text-dusk hover:text-rose-300"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <form onSubmit={saveNote} className="mt-3 flex gap-2">
              <label htmlFor="memory-note" className="sr-only">
                Ghi chú mới
              </label>
              <input
                id="memory-note"
                value={draftNote}
                onChange={(e) => setDraftNote(e.target.value)}
                placeholder="Một note nhỏ về ký ức này..."
                className="field"
              />
              <button type="submit" className="btn-primary shrink-0 px-5" disabled={!draftNote.trim()}>
                Lưu
              </button>
            </form>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}
