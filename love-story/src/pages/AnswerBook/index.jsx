import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, BookHeart, MessageCircleQuestion, PenLine } from 'lucide-react'
import { fetchAnswerHistory, fetchAnswerSummary, submitLateAnswer } from '../../utils/loveStoryApi'
import { usePreferences } from '../../hooks/preferencesContext'
import InlineError from '../../components/ui/InlineError'

const PAGE = 20
const MAX = 500
const EASE = [0.22, 1, 0.36, 1]
const ZONE = 'Asia/Ho_Chi_Minh'
const WEEKDAYS = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy']
const FILTERS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'both', label: 'Cả hai cùng trả lời' },
  { id: 'one', label: 'Còn thiếu một người' },
]
// Chỉ tài khoản nam: mọi ngày đã qua anh chưa trả lời, kể cả ngày không ai trả lời.
const MINE_MISSING = { id: 'mine_missing', label: 'Ngày anh chưa trả lời' }

// 'YYYY-MM-DD' → phần ngày tháng, không lệch múi giờ (không qua Date UTC).
function parts(key) {
  const [y, m, d] = key.split('-').map(Number)
  return { y, m, d, weekday: WEEKDAYS[new Date(y, m - 1, d).getDay()] }
}

const fmtDate = (key) => {
  const { y, m, d } = parts(key)
  return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`
}

function fmtTime(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', timeZone: ZONE })
}

// Gom các ngày (đã sắp mới → cũ) theo tháng, giữ nguyên thứ tự.
function groupByMonth(items) {
  const groups = []
  for (const it of items) {
    const key = it.date.slice(0, 7)
    const last = groups[groups.length - 1]
    if (last?.key === key) last.items.push(it)
    else groups.push({ key, items: [it] })
  }
  return groups
}

function Stat({ value, unit, label }) {
  return (
    <div className="surface flex flex-col gap-1 rounded-3xl px-5 py-4">
      <dt className="order-2 text-sm text-mist">{label}</dt>
      <dd className="order-1 font-display text-4xl leading-none text-gold-soft lining-nums tabular-nums">
        {value}
        {unit && <span className="ml-1.5 font-sans text-sm text-dusk">{unit}</span>}
      </dd>
    </div>
  )
}

function LateForm({ date, onSaved, onCancel }) {
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const id = `late-${date}`

  async function submit(e) {
    e.preventDefault()
    const text = draft.trim()
    if (!text) {
      setError('Viết vài chữ trước khi lưu nhé')
      return
    }
    setSending(true)
    setError('')
    try {
      onSaved(await submitLateAnswer(date, text))
    } catch (err) {
      setError(err.message || 'Chưa lưu được, thử lại nhé')
      setSending(false)
    }
  }

  return (
    <form onSubmit={submit} className="mt-2 flex flex-col gap-2">
      <label htmlFor={id} className="text-sm text-mist">
        Câu trả lời bù cho ngày {fmtDate(date)}
      </label>
      <textarea
        id={id}
        autoFocus
        value={draft}
        onChange={(e) => setDraft(e.target.value.slice(0, MAX))}
        maxLength={MAX}
        rows={3}
        className="field !rounded-2xl resize-y text-[15px] leading-relaxed"
        placeholder="Muộn một chút, nhưng vẫn thật lòng…"
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-dusk tabular-nums">
          {draft.length}/{MAX}
        </span>
        <div className="flex gap-2">
          <button type="button" className="btn-ghost" onClick={onCancel} disabled={sending}>
            Huỷ
          </button>
          <button type="submit" className="btn-primary" disabled={sending}>
            {sending ? 'Đang lưu…' : 'Lưu'}
          </button>
        </div>
      </div>
      <InlineError message={error} />
    </form>
  )
}

function Answer({ name, text, at, late, tone, canLate, date, onLateSaved }) {
  const [writing, setWriting] = useState(false)
  const border = tone === 'male' ? 'border-gold/50' : 'border-rose-300/50'
  return (
    <div className={`border-l-2 ${border} pl-4`}>
      <p className="flex flex-wrap items-baseline gap-x-2 text-xs font-semibold uppercase tracking-[0.18em] text-gold">
        {name}
        {text && late && (
          <span className="rounded-full border border-white/15 px-2 py-0.5 font-normal normal-case tracking-normal text-mist">
            trả lời bù
          </span>
        )}
        {text && at && !late && (
          <span className="font-normal normal-case tracking-normal text-dusk tabular-nums">lúc {fmtTime(at)}</span>
        )}
      </p>
      {text ? (
        <p className="mt-1.5 whitespace-pre-wrap break-words text-[15px] leading-relaxed text-blush">{text}</p>
      ) : writing ? (
        <LateForm
          date={date}
          onCancel={() => setWriting(false)}
          onSaved={(day) => {
            setWriting(false)
            onLateSaved(day)
          }}
        />
      ) : (
        <>
          <p className="mt-1.5 text-[15px] italic text-dusk">Hôm ấy {name} chưa trả lời.</p>
          {canLate && (
            <button type="button" onClick={() => setWriting(true)} className="btn-ghost mt-2 -ml-2 !px-3">
              <PenLine className="h-4 w-4" aria-hidden="true" />
              Trả lời bù
            </button>
          )}
        </>
      )}
    </div>
  )
}

function DayEntry({ day, names, animate, isMale, onLateSaved }) {
  const { d, weekday } = parts(day.date)
  return (
    <motion.article
      initial={animate ? { opacity: 0, y: 14 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: EASE }}
      aria-label={`${weekday}, ${fmtDate(day.date)}`}
      className="grid gap-4 border-t border-white/10 py-7 sm:grid-cols-[5.5rem_1fr] sm:gap-6"
    >
      <div className="flex items-baseline gap-3 sm:flex-col sm:gap-1" aria-hidden="true">
        <span className="font-display text-5xl leading-none text-blush lining-nums tabular-nums">{String(d).padStart(2, '0')}</span>
        <span className="text-xs uppercase tracking-[0.18em] text-dusk">{weekday}</span>
      </div>
      <div className="min-w-0">
        <p className="font-display text-2xl italic leading-snug text-gold-soft text-balance">“{day.question}”</p>
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <Answer
            name={names.male}
            text={day.male_answer}
            at={day.male_at}
            late={day.male_late}
            tone="male"
            canLate={isMale}
            date={day.date}
            onLateSaved={onLateSaved}
          />
          <Answer
            name={names.female}
            text={day.female_answer}
            at={day.female_at}
            late={day.female_late}
            tone="female"
          />
        </div>
      </div>
    </motion.article>
  )
}

function EmptyState({ filter }) {
  const text =
    filter === 'mine_missing'
      ? 'Ngày nào anh cũng đã trả lời rồi.'
      : filter === 'both'
      ? 'Chưa có ngày nào cả hai cùng trả lời.'
      : filter === 'one'
        ? 'Ngày nào cũng đủ cả hai người trả lời. Giỏi ghê.'
        : 'Sổ còn trống. Câu trả lời hôm nay sẽ vào sổ khi qua ngày mới.'
  return (
    <div className="flex flex-col items-center gap-4 py-16 text-center">
      <BookHeart className="h-10 w-10 text-gold/70" aria-hidden="true" />
      <p className="max-w-sm text-mist text-balance">{text}</p>
      <Link to="/home" className="btn-ghost">
        <MessageCircleQuestion className="h-4 w-4" aria-hidden="true" />
        Trả lời câu hôm nay
      </Link>
    </div>
  )
}

// Trang "Sổ câu trả lời": mọi ngày đã qua của câu hỏi mỗi ngày, kèm câu hỏi đã
// lưu và câu trả lời của cả hai. Câu của hôm nay chỉ vào sổ khi qua ngày, để ai
// chưa trả lời vẫn không đọc trước được câu của người kia.
export default function AnswerBookPage() {
  const { reducedMotion, lite } = usePreferences()
  const [summary, setSummary] = useState(null)
  const [summaryError, setSummaryError] = useState('')
  const [filter, setFilter] = useState('all')
  const [items, setItems] = useState([])
  const [status, setStatus] = useState('loading') // loading | more | idle | error
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [firstNew, setFirstNew] = useState(0)
  const request = useRef(0)
  const count = useRef(0)

  const loadSummary = useCallback(async () => {
    setSummaryError('')
    try {
      setSummary(await fetchAnswerSummary())
    } catch (err) {
      setSummaryError(err.message || 'Không tải được thống kê')
    }
  }, [])

  // Đổi bộ lọc khi trang trước còn đang tải: chỉ nhận kết quả của lần gọi mới nhất.
  const loadPage = useCallback(async (which, before, append) => {
    const id = ++request.current
    setStatus(append ? 'more' : 'loading')
    setError('')
    // Tải lại từ đầu (đổi bộ lọc / thử lại trang đầu): bỏ danh sách cũ ngay, để lỗi
    // không để lại ngày của bộ lọc trước dưới nút của bộ lọc mới.
    if (!append) {
      count.current = 0
      setItems([])
      setDone(false)
    }
    try {
      const page = await fetchAnswerHistory(before, PAGE, which)
      if (id !== request.current) return
      setFirstNew(append ? count.current : 0)
      count.current = append ? count.current + page.length : page.length
      setItems((list) => (append ? [...list, ...page] : page))
      setDone(page.length < PAGE)
      setStatus('idle')
    } catch (err) {
      if (id !== request.current) return
      setError(err.message || 'Không tải được sổ câu trả lời')
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    const t = setTimeout(loadSummary, 0)
    return () => clearTimeout(t)
  }, [loadSummary])

  useEffect(() => {
    const t = setTimeout(() => loadPage(filter, null, false), 0)
    return () => clearTimeout(t)
  }, [filter, loadPage])

  useEffect(() => {
    const prev = document.title
    document.title = 'Sổ câu trả lời'
    return () => {
      document.title = prev
    }
  }, [])

  const groups = useMemo(() => groupByMonth(items), [items])
  const names = { male: summary?.male_name || 'Anh', female: summary?.female_name || 'Em' }
  const last = items[items.length - 1]?.date
  const animate = !(reducedMotion || lite)
  const isMale = summary?.me_partner === 'male'
  const filters = isMale ? [...FILTERS, MINE_MISSING] : FILTERS

  // Lưu bù xong: thay ngày đó trong danh sách (giữ lại cả khi đang lọc "chưa trả lời"
  // để anh thấy câu vừa viết) và tính lại thống kê.
  function onLateSaved(day) {
    setFirstNew(Number.MAX_SAFE_INTEGER)
    setItems((list) => list.map((it) => (it.date === day.date ? day : it)))
    loadSummary()
  }
  let index = 0

  return (
    <div className="relative min-h-svh overflow-x-clip bg-night text-blush">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(60%_40%_at_15%_10%,rgba(190,18,60,0.14),transparent),radial-gradient(50%_40%_at_90%_70%,rgba(230,196,138,0.07),transparent)]"
      />
      <main className="relative z-10 mx-auto max-w-4xl px-5 pb-24 pt-6 sm:px-8">
        <Link to="/home" className="btn-ghost -ml-2 !px-3">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Về trang chính
        </Link>

        <header className="mt-10 sm:mt-14">
          <p className="flex items-center gap-1.5 text-xs uppercase tracking-[0.28em] text-gold">
            <MessageCircleQuestion className="h-3.5 w-3.5" aria-hidden="true" />
            Câu hỏi mỗi ngày
          </p>
          <h1 className="mt-3 font-display text-5xl leading-tight text-blush sm:text-6xl">Sổ câu trả lời</h1>
          <p className="mt-4 max-w-xl text-mist text-balance">
            Mỗi ngày một câu hỏi nhỏ, và những gì {names.male} với {names.female} đã nói với nhau.
            {summary?.first_date && <> Trang đầu tiên viết ngày {fmtDate(summary.first_date)}.</>}
          </p>
        </header>

        <section aria-label="Thống kê" className="mt-10">
          {summary ? (
            <>
              <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <Stat value={summary.total_days} unit="ngày" label="Đã ghi vào sổ" />
                <Stat value={summary.both_days} unit="ngày" label="Cả hai cùng trả lời" />
                <Stat value={summary.current_streak} unit="ngày" label="Chuỗi hiện tại" />
                <Stat value={summary.longest_streak} unit="ngày" label="Chuỗi dài nhất" />
              </dl>
              <p className="mt-3 text-sm text-dusk">
                {names.male} trả lời {summary.male_days} ngày · {names.female} trả lời {summary.female_days} ngày
                {summary.guess_total > 0 && (
                  <>
                    {' · '}Hiểu nhau{' '}
                    <span className="font-semibold text-gold-soft">
                      {Math.round(((summary.guess_right + 0.5 * summary.guess_close) / summary.guess_total) * 100)}%
                    </span>{' '}
                    qua {summary.guess_total} lần đoán
                  </>
                )}
              </p>
            </>
          ) : summaryError ? (
            <InlineError message={summaryError} onRetry={loadSummary} />
          ) : (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4" aria-hidden="true">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-[5.5rem] animate-pulse rounded-3xl bg-white/[0.04]" />
              ))}
            </div>
          )}
        </section>

        <div role="group" aria-label="Lọc các ngày" className="mt-10 flex flex-wrap gap-2">
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
              className="inline-flex min-h-11 items-center rounded-full border border-white/15 px-4 text-sm text-mist transition-colors hover:bg-white/5 aria-pressed:border-gold/60 aria-pressed:bg-gold/10 aria-pressed:text-gold-soft"
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="mt-8" aria-busy={status === 'loading'}>
          {status === 'loading' ? (
            <div className="flex flex-col gap-4" role="status" aria-label="Đang tải sổ">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-40 animate-pulse rounded-3xl bg-white/[0.04]" />
              ))}
            </div>
          ) : items.length === 0 && status !== 'error' ? (
            <EmptyState filter={filter} />
          ) : (
            groups.map((g) => {
              const [y, m] = g.key.split('-').map(Number)
              return (
                <section key={g.key} aria-labelledby={`thang-${g.key}`} className="mb-6">
                  <h2
                    id={`thang-${g.key}`}
                    className="sticky top-0 z-10 -mx-5 flex items-baseline gap-3 bg-night/85 px-5 py-3 backdrop-blur sm:-mx-8 sm:px-8"
                  >
                    <span className="font-display text-3xl text-blush lining-nums">Tháng {m}</span>
                    <span className="text-sm text-dusk tabular-nums">
                      {y} · {g.items.length} ngày
                    </span>
                  </h2>
                  {g.items.map((day) => {
                    const i = index++
                    return (
                      <DayEntry
                        key={day.date}
                        day={day}
                        names={names}
                        animate={animate && i >= firstNew}
                        isMale={isMale}
                        onLateSaved={onLateSaved}
                      />
                    )
                  })}
                </section>
              )
            })
          )}

          <InlineError
            message={error}
            onRetry={() => loadPage(filter, items.length ? last : null, items.length > 0)}
            className="mt-4"
          />

          {!done && items.length > 0 && status !== 'loading' && (
            <div className="mt-6 flex justify-center">
              <button
                type="button"
                onClick={() => loadPage(filter, last, true)}
                disabled={status === 'more'}
                className="btn-ghost"
              >
                {status === 'more' ? 'Đang tải…' : 'Xem những ngày trước'}
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
