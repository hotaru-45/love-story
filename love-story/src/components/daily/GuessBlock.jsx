import { useState } from 'react'
import { Check, Eye, Send, X } from 'lucide-react'
import { useDaily } from '../../hooks/dailyContext'
import InlineError from '../ui/InlineError'

const MAX = 500
const SCORES = [
  { key: 'right', label: 'Đúng', Icon: Check },
  { key: 'close', label: 'Gần đúng', Icon: Eye },
  { key: 'wrong', label: 'Sai', Icon: X },
]
const SCORE_LABEL = { right: 'Đoán đúng', close: 'Gần đúng', wrong: 'Đoán sai' }

function ScoreTag({ score }) {
  if (!score) return <span className="text-xs text-dusk">Chưa chấm</span>
  const tone = score === 'right' ? 'text-gold' : score === 'close' ? 'text-rose-200' : 'text-dusk'
  return <span className={`text-xs font-semibold ${tone}`}>{SCORE_LABEL[score]}</span>
}

// Đoán câu người kia sẽ trả lời. Server chỉ gửi lời người kia đoán về mình khi
// mình đã trả lời, nên ở đây không có gì cần giấu thêm.
export default function GuessBlock({ question, names, me, other }) {
  const { submitGuess, scoreGuess } = useDaily()
  const [draft, setDraft] = useState('')
  const [skipped, setSkipped] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  if (!me || !question.my_answer) return null
  const bothAnswered = Boolean(question.partner_answer)
  const nothingToShow = !question.can_guess && !question.my_guess && !question.partner_guess
  if (nothingToShow || (question.can_guess && skipped)) return null

  async function run(fn) {
    setBusy(true)
    setError(null)
    try {
      await fn()
    } catch (err) {
      setError(err.message || 'Chưa lưu được, thử lại nhé')
    } finally {
      setBusy(false)
    }
  }

  async function handleGuess(e) {
    e.preventDefault()
    const text = draft.trim()
    if (!text) {
      setError('Viết lời đoán trước đã')
      return
    }
    await run(async () => {
      await submitGuess(text)
      setDraft('')
    })
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      {question.can_guess ? (
        <form onSubmit={handleGuess} className="flex flex-col gap-2">
          <label htmlFor="daily-guess" className="text-sm text-mist">
            Đoán xem {names[other]} sẽ trả lời gì? <span className="text-dusk">(không bắt buộc)</span>
          </label>
          <textarea
            id="daily-guess"
            value={draft}
            onChange={(e) => setDraft(e.target.value.slice(0, MAX))}
            maxLength={MAX}
            rows={2}
            className="field !rounded-2xl resize-y font-serif text-[16px]"
            placeholder={`Mình đoán ${names[other]} sẽ nói…`}
          />
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-ghost" onClick={() => setSkipped(true)} disabled={busy}>
              Bỏ qua
            </button>
            <button type="submit" className="btn-primary" disabled={busy}>
              <Send className="h-4 w-4" aria-hidden="true" />
              {busy ? 'Đang gửi…' : 'Gửi lời đoán'}
            </button>
          </div>
        </form>
      ) : (
        <>
          {question.my_guess && (
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs uppercase tracking-[0.2em] text-gold">Bạn đoán {names[other]}</p>
                {bothAnswered ? <ScoreTag score={question.my_guess_score} /> : <span className="text-xs text-dusk">Chờ {names[other]} trả lời</span>}
              </div>
              <p className="whitespace-pre-wrap font-serif text-[15px] text-blush">“{question.my_guess}”</p>
            </div>
          )}
          {question.partner_guess && (
            <div className="flex flex-col gap-2 border-t border-white/10 pt-3 first:border-t-0 first:pt-0">
              <p className="text-xs uppercase tracking-[0.2em] text-gold">{names[other]} đoán bạn</p>
              <p className="whitespace-pre-wrap font-serif text-[15px] text-blush">“{question.partner_guess}”</p>
              <div role="group" aria-label={`Chấm lời ${names[other]} đoán`} className="flex flex-wrap gap-2">
                {SCORES.map(({ key, label, Icon }) => {
                  const on = question.partner_guess_score === key
                  return (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={on}
                      disabled={busy}
                      onClick={() => run(() => scoreGuess(key))}
                      className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm transition-colors duration-200 ${
                        on ? 'border-rose-300/60 bg-rose-600 text-white' : 'border-white/10 text-mist hover:bg-white/10'
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      {label}
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </>
      )}
      <InlineError message={error} />
    </div>
  )
}
