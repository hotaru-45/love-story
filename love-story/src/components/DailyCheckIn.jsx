import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { App as AntdApp } from 'antd'
import { Check, ChevronDown, Flame, Gift, Heart, Hourglass, Sparkles, Trophy } from 'lucide-react'
import dayjs from 'dayjs'
import 'dayjs/locale/vi'
import { useDaily } from '../hooks/dailyContext'
import { useLoveStoryData } from '../hooks/loveStoryDataContext'
import SectionHeading from './ui/SectionHeading'
import InlineError from './ui/InlineError'
import YearCelebration from './YearCelebration'
import MoodPicker from './daily/MoodPicker'
import DailyQuestionCard from './daily/DailyQuestionCard'
import Art from './ui/Art'
import { moodLabel, moodMeta } from '../data/dailyMoodMeta'

dayjs.locale('vi')

const EASE = [0.22, 1, 0.36, 1]
const MILESTONES = [7, 30, 100, 200, 300, 365]
const CELEBRATED_KEY = 'love-year-celebrated'

function usePartnerNames() {
  const { coupleInfo } = useLoveStoryData()
  return { male: coupleInfo.person1 || 'Anh', female: coupleInfo.person2 || 'Em' }
}

/* ---------------- Thẻ "Hôm nay" ---------------- */

function PartnerStatus({ name, done, isMe, mood }) {
  const m = moodMeta(mood)
  return (
    <div
      className={`flex flex-1 items-center gap-3 rounded-2xl border px-4 py-3 transition-colors duration-300 ${
        done ? 'border-rose-300/30 bg-rose-500/10' : 'border-white/10 bg-white/[0.03]'
      }`}
    >
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-display text-lg transition-colors duration-300 ${
          done ? 'bg-gradient-to-br from-rose-400 to-rose-600 text-white' : 'bg-white/8 text-mist'
        }`}
        aria-hidden="true"
      >
        {done ? <Check className="h-5 w-5" /> : name.trim()[0]}
      </span>
      <div className="min-w-0">
        <p className="truncate text-[15px] text-blush">
          {name}
          {isMe && <span className="ml-1.5 text-xs text-gold">(bạn)</span>}
        </p>
        <p className={`flex flex-wrap items-center gap-x-1.5 text-sm ${done ? 'text-rose-200' : 'text-dusk'}`}>
          {done ? 'Đã điểm danh' : 'Chưa điểm danh'}
          {m && (
            <span className="inline-flex items-center gap-1 text-mist">
              <span aria-hidden="true">·</span>
              <Art name={m.art} still className="h-5 w-5" />
              {m.label}
            </span>
          )}
        </p>
      </div>
    </div>
  )
}

function TodayCard() {
  const { status, checkIn, setMood } = useDaily()
  const { message } = AntdApp.useApp()
  const names = usePartnerNames()
  const [pending, setPending] = useState(false)
  const [draftMood, setDraftMood] = useState('')
  const sentDraftRef = useRef('')
  const [moodError, setMoodError] = useState(null)
  const [failedMood, setFailedMood] = useState('')

  const me = status.me?.partner || ''
  const other = me === 'male' ? 'female' : 'male'
  const meDone = me ? status[`today_${me}`] : false
  const otherDone = me ? status[`today_${other}`] : false
  const bothDone = status.today_male && status.today_female
  // Đã điểm danh → cảm xúc lấy từ server và đổi ngay; chưa → giữ nháp, gửi kèm lúc điểm danh.
  const moodValue = meDone ? status[`today_${me}_mood`] || '' : draftMood

  // Chọn cảm xúc rồi điểm danh bằng cách trả lời câu hỏi → gửi nốt cảm xúc nháp.
  const serverMood = meDone ? status[`today_${me}_mood`] || '' : ''
  useEffect(() => {
    if (!meDone || serverMood || !draftMood || sentDraftRef.current === draftMood) return
    sentDraftRef.current = draftMood
    setMood(draftMood).catch(() => {})
  }, [meDone, serverMood, draftMood, setMood])

  async function handleMood(next) {
    if (!meDone) {
      setDraftMood(next)
      return
    }
    setMoodError(null)
    try {
      await setMood(next)
    } catch (err) {
      // Provider đã hoàn tác về cảm xúc cũ → nhớ lựa chọn vừa hỏng để "Thử lại" gửi đúng nó.
      setFailedMood(next)
      setMoodError(err.message || 'Chưa lưu được cảm xúc, thử lại nhé')
    }
  }

  async function handleCheckIn() {
    setPending(true)
    try {
      await checkIn(draftMood || undefined)
      navigator.vibrate?.(30)
    } catch (err) {
      message.error(err.message || 'Điểm danh thất bại, thử lại nhé')
    } finally {
      setPending(false)
    }
  }

  let hint
  if (!me) hint = 'Tài khoản này chỉ để xem. Đăng nhập bằng tài khoản riêng của mỗi người để điểm danh.'
  else if (bothDone) hint = 'Hôm nay trọn vẹn rồi — thêm một trái tim sáng lên.'
  else if (meDone) hint = `Bạn đã điểm danh. Đang chờ ${names[other]}…`
  else if (otherDone) hint = `${names[other]} đã điểm danh rồi, tới lượt bạn!`
  else hint = 'Cả hai cùng điểm danh thì ngày hôm nay sẽ sáng lên một trái tim.'

  return (
    <div className="surface relative overflow-hidden rounded-[2rem] p-6 sm:p-8">
      <AnimatePresence>
        {bothDone && (
          <motion.div
            key="glow"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_60%_at_50%_0%,color-mix(in_srgb,var(--color-rose-500)_18%,transparent),transparent)]"
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      <div className="relative">
        <p className="text-xs uppercase tracking-[0.28em] text-gold">Hôm nay</p>
        <p className="mt-1 font-display text-3xl capitalize text-blush">
          {dayjs(status.today).format('dddd, DD/MM/YYYY')}
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <PartnerStatus name={names.male} done={status.today_male} isMe={me === 'male'} mood={status.today_male_mood} />
          <PartnerStatus name={names.female} done={status.today_female} isMe={me === 'female'} mood={status.today_female_mood} />
        </div>

        {me && (
          <div className="mt-6">
            <p className="mb-3 text-sm text-mist">Hôm nay bạn thấy thế nào?</p>
            <MoodPicker value={moodValue} onChange={handleMood} />
            <InlineError message={moodError} onRetry={() => handleMood(failedMood || moodValue)} className="mt-3" />
          </div>
        )}

        <p className="mt-5 min-h-[1.5rem] text-[15px] text-mist" role="status" aria-live="polite">
          {hint}
        </p>

        {me && (
          <div className="mt-5">
            {meDone ? (
              <span className="inline-flex min-h-12 items-center gap-2 rounded-full border border-rose-300/30 bg-rose-500/10 px-5 text-[15px] text-rose-100">
                <Heart className="h-4 w-4 text-rose-400" fill="currentColor" aria-hidden="true" />
                Bạn đã điểm danh hôm nay
              </span>
            ) : (
              <button type="button" onClick={handleCheckIn} disabled={pending} className="btn-primary px-7 py-3.5 text-base">
                <Heart className={`h-5 w-5 ${pending ? 'animate-pulse' : ''}`} aria-hidden="true" />
                {pending ? 'Đang điểm danh…' : 'Điểm danh hôm nay'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

/* ---------------- Tiến độ năm ---------------- */

function ProgressRing({ value, target }) {
  const pct = Math.min(1, value / target)
  const r = 52
  const c = 2 * Math.PI * r
  return (
    <div className="relative h-36 w-36 shrink-0">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" />
        <motion.circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke="url(#ring-grad)"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          whileInView={{ strokeDashoffset: c * (1 - pct) }}
          viewport={{ once: true }}
          transition={{ duration: 1.4, ease: EASE }}
        />
        <defs>
          <linearGradient id="ring-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" style={{ stopColor: 'var(--color-rose-400)' }} />
            <stop offset="100%" style={{ stopColor: 'var(--color-gold)' }} />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-4xl lining-nums tabular-nums leading-none text-blush">{value}</span>
        <span className="mt-1 text-xs text-dusk">/ {target} ngày</span>
      </div>
    </div>
  )
}

function YearProgress({ onCelebrate }) {
  const { status } = useDaily()
  const left = Math.max(0, status.target_days - status.full_days)

  return (
    <div className="surface flex flex-col gap-6 rounded-[2rem] p-6 sm:p-8">
      <div className="flex items-center gap-6">
        <ProgressRing value={status.full_days} target={status.target_days} />
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-[0.28em] text-gold">Hành trình một năm</p>
          {status.milestone_reached ? (
            <>
              <p className="mt-2 font-display text-2xl leading-snug text-blush">Tròn một năm rồi!</p>
              <button type="button" onClick={onCelebrate} className="btn-ghost mt-3">
                <Gift className="h-4 w-4 text-gold" aria-hidden="true" />
                Mở lại bất ngờ
              </button>
            </>
          ) : (
            <>
              <p className="mt-2 font-display text-2xl leading-snug text-blush">
                Còn <span className="text-gradient-rose">{left}</span> ngày nữa
              </p>
              <p className="mt-1 text-sm text-mist">là tròn một năm — có một bất ngờ đang chờ.</p>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-white/[0.04] p-4">
          <p className="flex items-center gap-1.5 text-xs text-dusk">
            <Flame className="h-3.5 w-3.5 text-rose-300" aria-hidden="true" /> Chuỗi hiện tại
          </p>
          <p className="mt-1 font-display text-3xl lining-nums text-blush">
            {status.current_streak} <span className="text-base text-mist">ngày</span>
          </p>
        </div>
        <div className="rounded-2xl bg-white/[0.04] p-4">
          <p className="flex items-center gap-1.5 text-xs text-dusk">
            <Trophy className="h-3.5 w-3.5 text-gold" aria-hidden="true" /> Chuỗi dài nhất
          </p>
          <p className="mt-1 font-display text-3xl lining-nums text-blush">
            {status.best_streak} <span className="text-base text-mist">ngày</span>
          </p>
        </div>
      </div>

      <ul className="flex flex-wrap gap-2" aria-label="Các mốc">
        {MILESTONES.map((m) => {
          const done = status.full_days >= m
          return (
            <li
              key={m}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs ${
                done ? 'border-gold/40 bg-gold/10 text-gold-soft' : 'border-white/10 text-dusk'
              }`}
            >
              {done ? <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> : <Hourglass className="h-3.5 w-3.5" aria-hidden="true" />}
              {m === 365 ? '1 năm' : `${m} ngày`}
              <span className="sr-only">{done ? '(đã đạt)' : '(chưa đạt)'}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/* ---------------- Lịch tim ---------------- */

// Không dùng màu làm tín hiệu duy nhất: tim đầy = cả hai, tim viền = một người,
// chấm = chưa ai, vòng = hôm nay.
function DayCell({ date, state, isToday, moods }) {
  const moodText = [
    moods?.male && `${moods.maleName}: ${moodLabel(moods.male).toLowerCase()}`,
    moods?.female && `${moods.femaleName}: ${moodLabel(moods.female).toLowerCase()}`,
  ]
    .filter(Boolean)
    .join(' · ')
  const label = `${dayjs(date).format('DD/MM/YYYY')}: ${
    state === 'full' ? 'cả hai đã điểm danh' : state === 'half' ? 'mới một người điểm danh' : state === 'future' ? 'chưa tới' : 'chưa điểm danh'
  }${moodText ? ` · ${moodText}` : ''}`
  return (
    <span
      title={label}
      aria-label={label}
      role="img"
      className={`flex aspect-square items-center justify-center rounded-md ${isToday ? 'ring-1 ring-gold ring-offset-1 ring-offset-plum-900' : ''}`}
    >
      {state === 'full' && <Heart className="h-[78%] w-[78%] text-rose-400" fill="currentColor" strokeWidth={0} />}
      {state === 'half' && <Heart className="h-[72%] w-[72%] text-gold" strokeWidth={2.25} />}
      {state === 'empty' && <span className="h-1.5 w-1.5 rounded-full bg-white/25" />}
      {state === 'future' && <span className="h-1 w-1 rounded-full bg-white/10" />}
    </span>
  )
}

// Chia theo "tháng yêu" (vd. 24/12 → 23/01) thay vì tháng dương lịch: một năm
// yêu bắt đầu giữa tháng sẽ vắt qua 13 tháng dương lịch, còn tháng yêu đúng 12.
function buildMonths(status) {
  const byDate = new Map(status.days.map((d) => [d.date, d]))
  // Mốc là 365 ngày ĐỦ (không cần liên tiếp): lỡ ngày nào thì lịch phải kéo dài
  // thêm, nên lấy max(start + 364, hôm nay + số ngày còn thiếu).
  const start = dayjs(status.year_start)
  const remaining = Math.max(0, status.target_days - status.full_days)
  const byTarget = start.add(status.target_days - 1, 'day')
  // Hôm nay chưa đủ đôi thì chính hôm nay là 1 trong các ngày còn thiếu.
  const todayRow = byDate.get(status.today)
  const todayFull = Boolean(todayRow?.male && todayRow?.female)
  const byToday = dayjs(status.today).add(todayFull ? remaining : remaining - 1, 'day')
  const end = byToday.isAfter(byTarget) ? byToday : byTarget
  const months = []
  for (let i = 0; ; i++) {
    const first = start.add(i, 'month')
    if (first.isAfter(end, 'day')) break
    const nextFirst = start.add(i + 1, 'month')
    const last = nextFirst.subtract(1, 'day').isAfter(end, 'day') ? end : nextFirst.subtract(1, 'day')
    const lead = (first.day() + 6) % 7 // thứ 2 là cột đầu
    const cells = Array.from({ length: lead }, () => null)
    for (let day = first; !day.isAfter(last, 'day'); day = day.add(1, 'day')) {
      const key = day.format('YYYY-MM-DD')
      const row = byDate.get(key)
      let state = 'empty'
      if (row?.male && row?.female) state = 'full'
      else if (row?.male || row?.female) state = 'half'
      else if (key > status.today) state = 'future'
      cells.push({ key, state, maleMood: row?.male_mood || '', femaleMood: row?.female_mood || '' })
    }
    const full = cells.filter((c) => c?.state === 'full').length
    months.push({
      key: first.format('YYYY-MM-DD'),
      from: first.format('YYYY-MM-DD'),
      to: last.format('YYYY-MM-DD'),
      label: `Tháng thứ ${i + 1}`,
      range: `${first.format('DD/MM')} – ${last.format('DD/MM')}`,
      cells,
      full,
    })
  }
  return months
}

function HeartCalendar() {
  const { status } = useDaily()
  const names = usePartnerNames()
  const [showAll, setShowAll] = useState(false)
  const months = useMemo(() => buildMonths(status), [status])
  const found = months.findIndex((m) => m.from <= status.today && status.today <= m.to)
  const todayIdx = found === -1 ? months.length - 1 : found
  const visible = showAll ? months : months.slice(Math.max(0, todayIdx - 3), todayIdx + 1)

  return (
    <div className="surface rounded-[2rem] p-6 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.28em] text-gold">Lịch tim</p>
          <h3 className="mt-1 font-display text-2xl text-blush">Mỗi ngày đủ đôi là một trái tim</h3>
        </div>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-mist" aria-label="Chú thích">
          <li className="flex items-center gap-1.5">
            <Heart className="h-3.5 w-3.5 text-rose-400" fill="currentColor" strokeWidth={0} aria-hidden="true" /> Cả hai
          </li>
          <li className="flex items-center gap-1.5">
            <Heart className="h-3.5 w-3.5 text-gold" strokeWidth={2.25} aria-hidden="true" /> Một người
          </li>
          <li className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-white/25" aria-hidden="true" /> Chưa ai
          </li>
        </ul>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-x-6 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
        {visible.map((m) => (
          <section key={m.key} aria-label={`${m.label} (${m.range}): ${m.full} ngày trọn vẹn`}>
            <div className="mb-2 flex items-baseline justify-between">
              <h4 className="text-sm text-blush">
                {m.label} <span className="text-xs lining-nums text-dusk">· {m.range}</span>
              </h4>
              <span className="text-xs lining-nums text-dusk">{m.full} tim</span>
            </div>
            <div className="grid grid-cols-7 gap-0.5 text-center text-[10px] text-dusk" aria-hidden="true">
              {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((d) => (
                <span key={d} className="pb-1">
                  {d}
                </span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-0.5">
              {m.cells.map((c, i) =>
                !c || c.state === 'out' ? (
                  <span key={c?.key || `blank-${i}`} aria-hidden="true" />
                ) : (
                  <DayCell
                    key={c.key}
                    date={c.key}
                    state={c.state}
                    isToday={c.key === status.today}
                    moods={{ male: c.maleMood, female: c.femaleMood, maleName: names.male, femaleName: names.female }}
                  />
                ),
              )}
            </div>
          </section>
        ))}
      </div>

      {months.length > visible.length || showAll ? (
        <div className="mt-6 flex justify-center">
          <button type="button" onClick={() => setShowAll((s) => !s)} aria-expanded={showAll} className="btn-ghost">
            <ChevronDown className={`h-4 w-4 transition-transform ${showAll ? 'rotate-180' : ''}`} aria-hidden="true" />
            {showAll ? 'Thu gọn' : `Xem cả năm (${months.length} tháng)`}
          </button>
        </div>
      ) : null}
    </div>
  )
}

/* ---------------- Section ---------------- */

export default function DailyCheckIn() {
  const { status, error, refresh } = useDaily()
  const preview = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('celebrate')
  const [celebrating, setCelebrating] = useState(preview)

  // Lần đầu chạm mốc 365 trên máy này → tự mở màn hình chúc mừng một lần.
  useEffect(() => {
    if (!status?.milestone_reached || localStorage.getItem(CELEBRATED_KEY)) return
    const id = setTimeout(() => setCelebrating(true), 600)
    return () => clearTimeout(id)
  }, [status?.milestone_reached])

  function closeCelebration() {
    if (status?.milestone_reached) localStorage.setItem(CELEBRATED_KEY, '1')
    setCelebrating(false)
  }

  return (
    <section id="check-in" className="relative px-6 py-24 sm:py-32">
      <div className="mx-auto max-w-6xl">
        <SectionHeading
          art="hearts"
          eyebrow="Mỗi ngày · Điểm danh"
          title="Một ngày, hai trái tim"
          description="Mỗi ngày cả hai cùng điểm danh, một trái tim sẽ sáng lên. Đủ 365 trái tim là tròn một năm."
        />

        {!status ? (
          <div className="mx-auto mt-14 max-w-md text-center" role={error ? 'alert' : 'status'}>
            {error ? (
              <>
                <p className="text-mist">Chưa tải được phần điểm danh.</p>
                <button type="button" onClick={refresh} className="btn-ghost mt-4">
                  Thử lại
                </button>
              </>
            ) : (
              <div className="grid gap-4 md:grid-cols-2" aria-label="Đang tải">
                <div className="h-64 animate-pulse rounded-[2rem] bg-white/[0.04]" />
                <div className="h-64 animate-pulse rounded-[2rem] bg-white/[0.04]" />
              </div>
            )}
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.7, ease: EASE }}
            className="mt-14 flex flex-col gap-5"
          >
            <div className="grid gap-5 lg:grid-cols-2">
              <TodayCard />
              <DailyQuestionCard />
            </div>
            <YearProgress onCelebrate={() => setCelebrating(true)} />
            <HeartCalendar />
          </motion.div>
        )}
      </div>

      <YearCelebration open={celebrating} onClose={closeCelebration} preview={preview && !status?.milestone_reached} />
    </section>
  )
}
