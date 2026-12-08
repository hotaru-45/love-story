import { lazy, Suspense, useState } from 'react'
import { motion } from 'framer-motion'
import { BookOpen, Lock, MessageCircleQuestion, Pencil, Send } from 'lucide-react'
import { useDaily } from '../../hooks/dailyContext'
import { useLoveStoryData } from '../../hooks/loveStoryDataContext'
import InlineError from '../ui/InlineError'

const AnswerHistory = lazy(() => import('./AnswerHistory'))

const MAX = 500
const EASE = [0.22, 1, 0.36, 1]

function AnswerPaper({ who, text, flip }) {
  return (
    <motion.div
      className="paper flex min-h-[8.5rem] flex-col gap-2 rounded-2xl p-4"
      initial={flip ? { rotateY: 90, opacity: 0 } : false}
      animate={{ rotateY: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: EASE }}
    >
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose-700">{who}</p>
      <p className="whitespace-pre-wrap font-serif text-[16px] leading-relaxed text-ink">{text}</p>
    </motion.div>
  )
}

// Thẻ người kia khi mình chưa được xem: chỉ có nền mờ trang trí + một dòng chữ.
// KHÔNG có nội dung thật trong DOM (server cũng không gửi).
function HiddenPaper({ who, line }) {
  return (
    <div className="relative flex min-h-[8.5rem] flex-col gap-2 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">{who}</p>
      <div aria-hidden="true" className="flex flex-col gap-2 blur-[3px]">
        <span className="h-3 w-4/5 rounded-full bg-white/15" />
        <span className="h-3 w-3/5 rounded-full bg-white/10" />
        <span className="h-3 w-2/3 rounded-full bg-white/10" />
      </div>
      <p className="mt-auto flex items-center gap-1.5 text-sm text-mist">
        <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        {line}
      </p>
    </div>
  )
}

export default function DailyQuestionCard() {
  const { question, status, submitAnswer } = useDaily()
  const { coupleInfo } = useLoveStoryData()
  const names = { male: coupleInfo.person1 || 'Anh', female: coupleInfo.person2 || 'Em' }
  const me = status?.me?.partner || ''
  const other = me === 'male' ? 'female' : 'male'
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState(null)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [flipOnReveal, setFlipOnReveal] = useState(false)

  if (!question) {
    return <div className="surface h-full min-h-[20rem] animate-pulse rounded-[2rem]" aria-hidden="true" />
  }

  const answered = Boolean(question.my_answer)
  const showForm = me && (!answered || editing)
  const bothRevealed = answered && question.partner_answer

  function startEdit() {
    setDraft(question.my_answer || '')
    setEditing(true)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const text = draft.trim()
    if (!text) {
      setError('Viết vài chữ trước khi gửi nhé')
      return
    }
    setSending(true)
    setError(null)
    try {
      setFlipOnReveal(!answered && question.partner_answered)
      await submitAnswer(text)
      setEditing(false)
      setDraft('')
    } catch (err) {
      setError(err.message || 'Chưa gửi được câu trả lời, thử lại nhé')
    } finally {
      setSending(false)
    }
  }

  let otherLine
  if (!question.partner_answered) otherLine = answered ? `Đang chờ ${names[other]}…` : `${names[other]} chưa trả lời`
  else otherLine = `Trả lời để xem ${names[other]} nói gì`

  const counterNear = draft.length > MAX * 0.9

  return (
    <div className="surface flex flex-col gap-5 rounded-[2rem] p-6 sm:p-8">
      <div>
        <p className="flex items-center gap-1.5 text-xs uppercase tracking-[0.28em] text-gold">
          <MessageCircleQuestion className="h-3.5 w-3.5" aria-hidden="true" />
          Câu hỏi hôm nay
        </p>
        <p className="mt-2 font-display text-2xl leading-snug text-blush text-balance">“{question.question}”</p>
      </div>

      {showForm ? (
        <form onSubmit={handleSubmit} className="flex flex-col gap-2">
          <label htmlFor="daily-answer" className="text-sm text-mist">
            {editing ? 'Sửa câu trả lời của bạn' : 'Câu trả lời của bạn'}
          </label>
          <textarea
            id="daily-answer"
            value={draft}
            onChange={(e) => setDraft(e.target.value.slice(0, MAX))}
            maxLength={MAX}
            rows={4}
            aria-describedby="daily-answer-count"
            className="field !rounded-2xl resize-y font-serif text-[16px] leading-relaxed"
            placeholder="Viết thật lòng nhé…"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span id="daily-answer-count" className={`text-xs tabular-nums ${counterNear ? 'text-rose-300' : 'text-dusk'}`}>
              {draft.length}/{MAX}
            </span>
            <div className="flex gap-2">
              {editing && (
                <button type="button" className="btn-ghost" onClick={() => setEditing(false)} disabled={sending}>
                  Huỷ
                </button>
              )}
              <button type="submit" className="btn-primary" disabled={sending}>
                <Send className="h-4 w-4" aria-hidden="true" />
                {sending ? 'Đang gửi…' : editing ? 'Lưu' : 'Gửi câu trả lời'}
              </button>
            </div>
          </div>
          {!answered && <p className="text-xs text-dusk">Trả lời xong là tính luôn đã điểm danh hôm nay.</p>}
          <InlineError message={error} />
        </form>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2" role="status" aria-live="polite">
        {answered && !editing ? (
          <div className="relative">
            <AnswerPaper who={`${names[me]} (bạn)`} text={question.my_answer} flip={false} />
            <button
              type="button"
              onClick={startEdit}
              aria-label="Sửa câu trả lời của bạn"
              className="absolute right-1.5 top-1.5 inline-flex h-11 w-11 items-center justify-center rounded-full text-ink/70 hover:bg-black/5"
            >
              <Pencil className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : !me ? (
          <p className="text-sm text-dusk sm:col-span-2">Tài khoản này chỉ để xem câu hỏi.</p>
        ) : null}
        {me &&
          (bothRevealed ? (
            <AnswerPaper who={names[other]} text={question.partner_answer} flip={flipOnReveal} />
          ) : (
            <HiddenPaper who={names[other]} line={otherLine} />
          ))}
      </div>

      <div className="flex justify-end">
        <button type="button" onClick={() => setHistoryOpen(true)} className="btn-ghost">
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          Sổ câu trả lời
        </button>
      </div>

      {historyOpen && (
        <Suspense fallback={null}>
          <AnswerHistory open={historyOpen} onClose={() => setHistoryOpen(false)} names={names} />
        </Suspense>
      )}
    </div>
  )
}
