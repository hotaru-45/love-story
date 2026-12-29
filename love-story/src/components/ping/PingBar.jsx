import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Heart } from 'lucide-react'
import useResource from '../../hooks/useResource'
import { usePreferences } from '../../hooks/preferencesContext'
import { useDaily } from '../../hooks/dailyContext'
import { useLoveStoryData } from '../../hooks/loveStoryDataContext'
import { fetchPingStatus, markPingsSeen, sendPing } from '../../utils/loveStoryApi'
import Art from '../ui/Art'
import { PING_META, describePings } from '../../data/pingMeta'
import InlineError from '../ui/InlineError'

// Vài trái tim rơi nhẹ khi có cái chạm mới chưa xem (bỏ qua khi giảm chuyển động).
function HeartRain({ show }) {
  const hearts = [12, 28, 46, 63, 80]
  return (
    <AnimatePresence>
      {show && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[2rem]">
          {hearts.map((left, i) => (
            <motion.span
              key={left}
              className="absolute top-0 text-rose-400"
              style={{ left: `${left}%` }}
              initial={{ y: -20, opacity: 0 }}
              animate={{ y: 140, opacity: [0, 1, 0] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.2, delay: i * 0.08, ease: 'easeOut' }}
            >
              <Heart className="h-4 w-4 fill-current" />
            </motion.span>
          ))}
        </div>
      )}
    </AnimatePresence>
  )
}

export default function PingBar() {
  const { data, setData, error: loadError, reload } = useResource(fetchPingStatus)
  const { status } = useDaily()
  const { coupleInfo } = useLoveStoryData()
  const { reducedMotion: reduceMotion } = usePreferences()
  const [sending, setSending] = useState(null)
  const [justSent, setJustSent] = useState(null)
  const [error, setError] = useState(null)
  const [rain, setRain] = useState(false)
  const marking = useRef(false)

  const me = status?.me?.partner || ''
  const viewer = status && !me
  const otherName = me === 'female' ? coupleInfo.person1 || 'Anh' : coupleInfo.person2 || 'Em'

  // Bấm thông báo push khi tab đang mở sẵn chỉ focus cửa sổ (không đổi
  // visibility) — hỏi lại server để thấy cái chạm vừa tới.
  useEffect(() => {
    const onFocus = () => reload()
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [reload])

  // Có cái chạm mới chưa xem (lần nào cũng vậy, không chỉ lần đầu): rơi tim
  // rồi đánh dấu đã xem. unseen về 0 sau khi đánh dấu nên lần tới lại chạy.
  useEffect(() => {
    if (!data?.unseen || !me) return
    const start = setTimeout(() => {
      if (!reduceMotion) setRain(true)
    }, 0)
    if (!marking.current) {
      marking.current = true
      markPingsSeen()
        .then(setData)
        .catch(() => {})
        .finally(() => {
          marking.current = false
        })
    }
    return () => clearTimeout(start)
  }, [data?.unseen, me, reduceMotion, setData])

  useEffect(() => {
    if (!rain) return
    const off = setTimeout(() => setRain(false), 1600)
    return () => clearTimeout(off)
  }, [rain])

  async function handleSend(kind) {
    if (sending) return
    setSending(kind)
    setError(null)
    try {
      const next = await sendPing(kind)
      setData(next)
      setJustSent(kind)
      navigator.vibrate?.(10)
      setTimeout(() => setJustSent((k) => (k === kind ? null : k)), 1800)
    } catch (err) {
      setError(err.message || 'Chưa gửi được, thử lại nhé')
    } finally {
      setSending(null)
    }
  }

  const received = describePings(data?.received_today)
  const sent = describePings(data?.sent_today)

  return (
    <section id="ping" aria-labelledby="ping-title" className="surface relative scroll-mt-24 rounded-[2rem] p-6 sm:p-8 md:col-span-2">
      <HeartRain show={rain} />
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-[0.28em] text-gold">Một cái chạm</p>
          <h2 id="ping-title" className="mt-1 font-display text-2xl text-blush">
            Gửi cho {otherName} điều bạn đang nghĩ
          </h2>
          <p role="status" aria-atomic="true" className="mt-2 text-sm text-mist">
            {viewer
              ? 'Tài khoản xem không gửi được cái chạm.'
              : received
                ? `Hôm nay ${otherName} gửi bạn ${received}.`
                : 'Hôm nay chưa có cái chạm nào.'}
            {!viewer && sent && <span className="text-dusk"> Bạn đã gửi {sent}.</span>}
          </p>
        </div>

        <ul className="grid grid-cols-4 gap-3 sm:flex sm:gap-4" aria-label="Các cái chạm">
          {PING_META.map(({ key, label, art }) => {
            const active = justSent === key
            return (
              <li key={key} className="flex flex-col items-center gap-1.5">
                <motion.button
                  type="button"
                  onClick={() => handleSend(key)}
                  disabled={viewer || Boolean(sending)}
                  whileTap={reduceMotion ? undefined : { scale: 0.88 }}
                  aria-label={`Gửi ${label.toLowerCase()} cho ${otherName}`}
                  className={`flex h-14 w-14 touch-manipulation items-center justify-center rounded-full border transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50 ${
                    active
                      ? 'border-rose-300/60 bg-rose-600'
                      : 'border-white/10 bg-white/[0.05] hover:bg-white/10'
                  }`}
                >
                  <Art name={art} still className={`h-9 w-9 transition-transform duration-200 ${active ? 'scale-115' : ''}`} />
                </motion.button>
                <span className="text-xs text-mist">{active ? 'Đã gửi' : label}</span>
              </li>
            )
          })}
        </ul>
      </div>
      <InlineError message={error || loadError} onRetry={loadError ? reload : undefined} className="mt-4" />
    </section>
  )
}
