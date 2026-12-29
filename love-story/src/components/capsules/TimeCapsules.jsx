import { Suspense, lazy, useCallback, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Tooltip } from 'antd'
import { Lock, Mail, MailOpen, PenLine } from 'lucide-react'
import SectionHeading from '../ui/SectionHeading'
import EmptyState from '../ui/EmptyState'
import InlineError from '../ui/InlineError'
import useResource from '../../hooks/useResource'
import { useDaily } from '../../hooks/dailyContext'
import { useLoveStoryData } from '../../hooks/loveStoryDataContext'
import {
  createTimeCapsule,
  deleteTimeCapsule,
  fetchTimeCapsules,
  markCapsuleRead,
  updateTimeCapsule,
} from '../../utils/loveStoryApi'
import CapsuleLetter from './CapsuleLetter'
import { formatKey } from './capsuleDates'

const CapsuleWriter = lazy(() => import('./CapsuleWriter'))

const EASE = [0.22, 1, 0.36, 1]

function statusLine(c) {
  if (c.locked) return `Mở vào ${formatKey(c.open_at)} · còn ${c.days_left} ngày`
  if (c.unread) return 'Vừa mở, chưa đọc'
  return `Đã mở ${formatKey(c.open_at)}`
}

function Envelope({ capsule, onOpen }) {
  // Thư còn khoá của người kia: không mở được, chỉ có tooltip.
  const sealed = capsule.locked && !capsule.is_mine
  const from = capsule.author_partner === 'male' ? 'Từ anh' : 'Từ em'
  const label = `${capsule.title}. ${from}. ${statusLine(capsule)}${sealed ? '. Chưa tới ngày mở' : ''}`

  const card = (
    <button
      type="button"
      aria-label={label}
      aria-disabled={sealed || undefined}
      onClick={() => !sealed && onOpen(capsule)}
      className={`envelope group flex aspect-[4/5] w-full flex-col items-center justify-between p-4 text-center transition-transform duration-300 ease-[var(--ease-out-soft)] sm:p-5 ${
        sealed ? 'cursor-not-allowed' : 'hover:-translate-y-1'
      }`}
    >
      <div className="relative z-10 flex w-full items-start justify-between">
        <span className="text-[11px] font-medium uppercase tracking-[0.2em] text-ink/70">{from}</span>
        {capsule.unread && (
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2 py-0.5 text-[11px] font-semibold text-white">
            <span className="h-1.5 w-1.5 rounded-full bg-white" aria-hidden="true" />
            Mới
          </span>
        )}
      </div>
      <span className="wax-seal relative z-10" aria-hidden="true">
        {capsule.locked ? <Lock className="h-5 w-5" /> : capsule.unread ? <Mail className="h-5 w-5" /> : <MailOpen className="h-5 w-5" />}
      </span>
      <div className="relative z-10 flex flex-col gap-1">
        <p className="line-clamp-2 font-display text-xl leading-tight text-ink text-balance">“{capsule.title}”</p>
        <p className="text-xs text-ink/75">{statusLine(capsule)}</p>
      </div>
    </button>
  )

  if (!sealed) return card
  return (
    <Tooltip title={`Lá thư này sẽ mở vào ${formatKey(capsule.open_at)}`}>
      <span className="block">{card}</span>
    </Tooltip>
  )
}

export default function TimeCapsules() {
  const { data, error, loading, reload, setData } = useResource(fetchTimeCapsules)
  const { status } = useDaily()
  const { coupleInfo } = useLoveStoryData()
  const canWrite = Boolean(status?.me?.partner)
  const [writer, setWriter] = useState(null) // null | { capsule?: object }
  const [reading, setReading] = useState(null)
  const [actionError, setActionError] = useState(null)
  const capsules = data || []

  const replace = useCallback(
    (next) => setData((list) => (list || []).map((c) => (c._id === next._id ? next : c))),
    [setData],
  )

  const handleRead = useCallback(
    (id) => {
      // Lạc quan: bỏ nhãn "Mới" ngay; lỗi thì để lần tải sau sửa lại.
      setData((list) => (list || []).map((c) => (c._id === id ? { ...c, unread: false } : c)))
      markCapsuleRead(id).then(replace).catch(() => {})
    },
    [replace, setData],
  )

  async function handleSubmit(values) {
    if (writer?.capsule) {
      const saved = await updateTimeCapsule({ _id: writer.capsule._id, ...values })
      replace(saved)
      setReading((r) => (r && r._id === saved._id ? saved : r))
    } else {
      const saved = await createTimeCapsule(values)
      setData((list) => [...(list || []), saved].sort((a, b) => (a.open_at < b.open_at ? -1 : 1)))
    }
  }

  async function handleDelete(capsule) {
    setActionError(null)
    try {
      await deleteTimeCapsule(capsule._id)
      setReading(null)
      setData((list) => (list || []).filter((c) => c._id !== capsule._id))
    } catch (err) {
      setReading(null)
      setActionError(err.message || 'Không xoá được lá thư')
    }
  }

  const closeLetter = useCallback(() => setReading(null), [])
  const writeButton = canWrite && (
    <button type="button" className="btn-primary" onClick={() => setWriter({})}>
      <PenLine className="h-4 w-4" aria-hidden="true" />
      Viết thư hẹn giờ
    </button>
  )

  return (
    <section id="capsules" className="relative mx-auto w-full max-w-5xl scroll-mt-24 px-6 py-24">
      <SectionHeading
        art="hourglass"
        eyebrow="Gửi tương lai"
        title="Thư hẹn giờ"
        description="Viết cho nhau một lá thư rồi khoá lại. Tới đúng ngày đã hẹn, lá thư mới chịu mở."
      />

      <div className="mt-12 flex flex-col gap-6">
        <InlineError message={error} onRetry={reload} />
        <InlineError message={actionError} onRetry={() => setActionError(null)} />

        {loading && !data ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="aspect-[4/5] animate-pulse rounded-[1.25rem] bg-white/[0.05]" />
            ))}
          </div>
        ) : capsules.length === 0 && !error ? (
          <EmptyState
            art="letter"
            title="Chưa có lá thư nào"
            description="Viết một lá cho ngày kỷ niệm 1 năm nhé?"
            action={writeButton}
          />
        ) : (
          <>
            <motion.ul
              className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6"
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, margin: '-60px' }}
              variants={{ show: { transition: { staggerChildren: 0.06 } } }}
            >
              {capsules.map((c) => (
                <motion.li
                  key={c._id}
                  variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } } }}
                >
                  <Envelope capsule={c} onOpen={setReading} />
                </motion.li>
              ))}
            </motion.ul>
            {writeButton && <div className="flex justify-center">{writeButton}</div>}
          </>
        )}
      </div>

      {writer && (
        <Suspense fallback={null}>
          <CapsuleWriter
            open
            capsule={writer.capsule}
            startDate={coupleInfo.startDate}
            onClose={() => setWriter(null)}
            onSubmit={handleSubmit}
          />
        </Suspense>
      )}

      <AnimatePresence>
        {reading && (
          <CapsuleLetter
            key={reading._id}
            capsule={reading}
            onClose={closeLetter}
            onRead={handleRead}
            onEdit={(c) => setWriter({ capsule: c })}
            onDelete={handleDelete}
          />
        )}
      </AnimatePresence>
    </section>
  )
}
