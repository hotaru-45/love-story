import { useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { Popconfirm } from 'antd'
import { Pencil, Trash2, X } from 'lucide-react'
import Portal from '../ui/Portal'
import { formatKey } from './capsuleDates'
import VoicePlayer from '../voice/VoicePlayer'
import { audioUrl } from '../../utils/loveStoryApi'

const EASE = [0.22, 1, 0.36, 1]

// Giữ Tab/Shift+Tab trong hộp thoại.
function trapFocus(e, root) {
  if (e.key !== 'Tab' || !root) return
  const items = root.querySelectorAll('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])')
  if (!items.length) return
  const first = items[0]
  const last = items[items.length - 1]
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault()
    last.focus()
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault()
    first.focus()
  }
}

// Lá thư mở trên nền giấy. Người nhận mở thư chưa đọc → báo server đã đọc.
export default function CapsuleLetter({ capsule, onClose, onRead, onEdit, onDelete }) {
  const dialogRef = useRef(null)
  const closeRef = useRef(null)
  const readSentRef = useRef(false)

  useEffect(() => {
    const prevFocus = document.activeElement
    closeRef.current?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      else trapFocus(e, dialogRef.current)
    }
    window.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
      prevFocus?.focus?.()
    }
  }, [onClose])

  useEffect(() => {
    if (capsule.unread && !readSentRef.current) {
      readSentRef.current = true
      onRead?.(capsule._id)
    }
  }, [capsule._id, capsule.unread, onRead])

  const from = capsule.author_partner === 'male' ? 'Anh' : 'Em'

  return (
    <Portal>
      <motion.div
        className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-6"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={(e) => e.target === e.currentTarget && onClose()}
      >
        <motion.article
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="capsule-letter-title"
          className="paper relative max-h-[90svh] w-full max-w-2xl overflow-y-auto rounded-t-[2rem] px-6 pb-8 pt-14 sm:rounded-[2rem] sm:px-12"
          initial={{ y: 60, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 40, opacity: 0 }}
          transition={{ duration: 0.55, ease: EASE }}
        >
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Đóng thư"
            className="absolute right-3 top-3 inline-flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-black/5"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>

          <p className="text-xs font-medium uppercase tracking-[0.28em] text-rose-700">
            {capsule.locked ? `Sẽ mở vào ${formatKey(capsule.open_at)}` : `Mở ngày ${formatKey(capsule.open_at)}`}
          </p>
          <h3 id="capsule-letter-title" className="mt-3 font-display text-4xl leading-tight text-ink text-balance">
            {capsule.title}
          </h3>
          <div className="mt-6 whitespace-pre-wrap font-serif text-[18px] leading-[1.75] text-ink">{capsule.content}</div>
          {capsule.FILE_VOICE && <VoicePlayer src={audioUrl(capsule.FILE_VOICE)} label="Giọng nói trong thư" tone="light" className="mt-6" />}
          <p className="mt-8 text-right font-display text-2xl italic text-rose-700">— {capsule.author_name || from}</p>

          {capsule.is_mine && (
            <div className="mt-8 flex flex-wrap justify-end gap-2 border-t border-black/10 pt-5">
              {capsule.locked && (
                <button
                  type="button"
                  onClick={() => onEdit(capsule)}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-black/10 px-4 text-sm text-ink hover:bg-black/5"
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" /> Sửa thư
                </button>
              )}
              <Popconfirm
                title="Xoá lá thư này?"
                description="Người kia sẽ không còn thấy lá thư nữa."
                okText="Xoá"
                cancelText="Giữ lại"
                okButtonProps={{ danger: true }}
                onConfirm={() => onDelete(capsule)}
              >
                <button
                  type="button"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-rose-200 px-4 text-sm text-rose-700 hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" /> Xoá
                </button>
              </Popconfirm>
            </div>
          )}
        </motion.article>
      </motion.div>
    </Portal>
  )
}
