import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Shuffle, X } from 'lucide-react'
import { useLoveStoryData } from '../hooks/loveStoryDataContext'
import { useUnlockSystem } from '../hooks/unlockContext'

// Trợ lý "gợi nhớ" — chỉ chọn ngẫu nhiên một chương đã mở để gợi lại, không
// gọi AI thật (ghi rõ trong tooltip để không gây hiểu lầm).
export default function MemoryAssistant({ onOpenStory }) {
  const { stories } = useLoveStoryData()
  const { isUnlocked } = useUnlockSystem()
  const [suggestion, setSuggestion] = useState(null)

  const available = stories.filter((s) => !s.locked || isUnlocked(s.id))
  if (!available.length) return null

  function recall() {
    const pool = available.length > 1 ? available.filter((s) => s.id !== suggestion?.id) : available
    setSuggestion(pool[Math.floor(Math.random() * pool.length)])
  }

  return (
    <div
      className="fixed bottom-5 left-4 z-40 flex flex-col items-start gap-3 sm:left-6"
      style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
    >
      <AnimatePresence>
        {suggestion && (
          <motion.div
            key={suggestion.id}
            initial={{ opacity: 0, y: 10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.25 }}
            role="status"
            className="glass relative w-[min(80vw,18rem)] rounded-3xl p-5 pr-10 shadow-2xl"
          >
            <p className="text-xs uppercase tracking-[0.22em] text-gold">Bỗng nhớ ra…</p>
            <p className="mt-2 font-display text-xl leading-snug text-blush">{suggestion.title}</p>
            {suggestion.date && <p className="mt-0.5 text-sm text-mist">{suggestion.date}</p>}
            <button
              type="button"
              onClick={() => {
                onOpenStory(stories.findIndex((s) => s.id === suggestion.id))
                setSuggestion(null)
              }}
              className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-rose-300 hover:text-rose-200"
            >
              Đọc lại
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setSuggestion(null)}
              aria-label="Bỏ qua gợi ý"
              className="icon-btn absolute right-1 top-1 h-10 w-10 text-dusk"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={recall}
        aria-label="Gợi lại một kỷ niệm ngẫu nhiên"
        title="Gợi lại một kỷ niệm ngẫu nhiên"
        className="glass flex h-12 w-12 items-center justify-center rounded-full text-blush shadow-xl transition-transform hover:text-rose-200 active:scale-95"
      >
        <Shuffle className="h-5 w-5" aria-hidden="true" />
      </button>
    </div>
  )
}
