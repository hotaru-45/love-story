import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Mail, MailOpen, X } from 'lucide-react'
import { useMonthlyAnniversary } from '../hooks/useMonthlyAnniversary'
import Portal from './ui/Portal'

const EASE = [0.22, 1, 0.36, 1]

// Nội dung thư được viết dạng template string nhiều dòng — tách thành
// từng đoạn theo dòng trống, gộp khoảng trắng/indent thừa trong mỗi đoạn.
function parseLetterContent(content = '') {
  return content
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
}

function LoveLetterButton({ isRead, onClick }) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: EASE }}
      aria-label={isRead ? 'Đọc lại lá thư tháng này' : 'Có một lá thư mới dành cho em'}
      className="glass flex min-h-12 items-center gap-2.5 rounded-full py-1.5 pl-1.5 pr-1.5 shadow-xl transition-transform active:scale-95 sm:pr-4"
    >
      <span
        className={`relative flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-gold to-rose-400 text-night ${
          isRead ? '' : 'animate-soft-glow'
        }`}
      >
        <Mail className="h-4 w-4" aria-hidden="true" />
        {!isRead && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-plum-900" />}
      </span>
      <span className="hidden text-sm text-blush sm:block">{isRead ? 'Thư tháng này' : 'Một lá thư cho em…'}</span>
    </motion.button>
  )
}

function LoveLetterModal({ letter, onClose, onRead }) {
  const [stage, setStage] = useState('envelope')
  const paragraphs = parseLetterContent(letter.content)

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  function openEnvelope() {
    setStage('letter')
    onRead()
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      role="dialog"
      aria-modal="true"
      aria-label={letter.title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-night/85 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <button type="button" onClick={onClose} aria-label="Đóng lá thư" className="icon-btn glass absolute right-4 top-4 z-10">
        <X className="h-5 w-5" aria-hidden="true" />
      </button>

      <div className="w-full max-w-xl" onClick={(e) => e.stopPropagation()}>
        <AnimatePresence mode="wait">
          {stage === 'envelope' ? (
            <motion.button
              key="envelope"
              type="button"
              onClick={openEnvelope}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10, scale: 0.97 }}
              transition={{ duration: 0.4, ease: EASE }}
              className="paper group mx-auto flex w-full max-w-sm flex-col items-center gap-4 rounded-[2rem] px-8 py-12 text-center"
            >
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-rose-500 to-rose-700 text-white shadow-lg transition-transform duration-300 group-hover:scale-105">
                <MailOpen className="h-7 w-7" aria-hidden="true" />
              </span>
              <p className="font-display text-xl italic text-ink">{letter.subtitle}</p>
              <span className="text-xs font-medium uppercase tracking-[0.24em] text-rose-700">Chạm để mở lá thư</span>
            </motion.button>
          ) : (
            <motion.article
              key="letter"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: EASE }}
              className="paper flex max-h-[85svh] flex-col overflow-hidden rounded-[1.5rem]"
            >
              <div className="flex-1 overflow-y-auto px-7 py-10 sm:px-12 sm:py-14">
                <header className="text-center">
                  <h2 className="font-display text-3xl font-medium leading-tight text-ink sm:text-4xl">{letter.title}</h2>
                  {letter.subtitle && <p className="mt-2 font-display text-lg italic text-ink/70">{letter.subtitle}</p>}
                </header>
                <div className="mx-auto my-7 h-px w-20 bg-gradient-to-r from-transparent via-rose-700/40 to-transparent" />
                <div className="space-y-4 font-display text-xl leading-relaxed text-ink/90">
                  {paragraphs.map((paragraph, i) => (
                    <p key={i}>{paragraph}</p>
                  ))}
                </div>
                {letter.signature && (
                  <p className="mt-10 text-right font-script text-4xl text-rose-700">{letter.signature}</p>
                )}
              </div>
            </motion.article>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  )
}

export default function MonthlyLoveLetter() {
  const { isActive, letter, isRead, markAsRead } = useMonthlyAnniversary()
  const [open, setOpen] = useState(false)

  if (!isActive || !letter) return null

  return (
    <>
      <LoveLetterButton isRead={isRead} onClick={() => setOpen(true)} />
      {/* Portal: nút nằm trong cụm nổi z-40, modal phải thoát ra khỏi stacking context đó */}
      <Portal>
        <AnimatePresence>
          {open && <LoveLetterModal letter={letter} onClose={() => setOpen(false)} onRead={markAsRead} />}
        </AnimatePresence>
      </Portal>
    </>
  )
}
