import { Suspense, lazy, useState } from 'react'
import { motion } from 'framer-motion'
import { Popconfirm } from 'antd'
import dayjs from 'dayjs'
import { CalendarPlus, Pencil, Plus, Trash2 } from 'lucide-react'
import useResource from '../../hooks/useResource'
import { useDaily } from '../../hooks/dailyContext'
import { createCoupleEvent, deleteCoupleEvent, fetchUpcomingEvents, updateCoupleEvent } from '../../utils/loveStoryApi'
import { eventKindMeta } from '../../data/eventKindMeta'
import InlineError from '../ui/InlineError'

const EventEditor = lazy(() => import('./EventEditor'))

const fmt = (key, f = 'DD/MM') => dayjs(key).format(f)

function EventActions({ event, onEdit, onDelete, tone = 'dark' }) {
  if (event.auto) return null
  const cls = tone === 'dark' ? 'text-mist hover:bg-white/10' : ''
  return (
    <div className="flex shrink-0 items-center">
      <button type="button" onClick={() => onEdit(event)} aria-label={`Sửa sự kiện ${event.title}`} className={`icon-btn ${cls}`}>
        <Pencil className="h-4 w-4" aria-hidden="true" />
      </button>
      <Popconfirm
        title="Xoá sự kiện này?"
        okText="Xoá"
        cancelText="Giữ lại"
        okButtonProps={{ danger: true }}
        onConfirm={() => onDelete(event)}
      >
        <button type="button" aria-label={`Xoá sự kiện ${event.title}`} className={`icon-btn ${cls}`}>
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </Popconfirm>
    </div>
  )
}

export default function UpcomingEvents({ className = '' }) {
  const { data, error, loading, reload } = useResource(fetchUpcomingEvents)
  const { status } = useDaily()
  const canWrite = Boolean(status?.me?.partner)
  const [editing, setEditing] = useState(null) // null | {} | { event }
  const [actionError, setActionError] = useState(null)
  const events = data || []
  const [main, ...rest] = events

  async function handleSubmit(values) {
    if (editing?.event) await updateCoupleEvent({ _id: editing.event._id, ...values })
    else await createCoupleEvent(values)
    await reload()
  }

  async function handleDelete(event) {
    setActionError(null)
    try {
      await deleteCoupleEvent(event._id)
      await reload()
    } catch (err) {
      setActionError(err.message || 'Không xoá được sự kiện')
    }
  }

  const addButton = canWrite && (
    <button type="button" onClick={() => setEditing({})} className="btn-ghost">
      <Plus className="h-4 w-4" aria-hidden="true" />
      Thêm
    </button>
  )

  return (
    <div className={`surface flex min-h-[220px] flex-col gap-4 rounded-[2rem] p-6 sm:p-7 ${className}`}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs uppercase tracking-[0.28em] text-gold">Sắp tới</p>
        {events.length > 0 && addButton}
      </div>

      <InlineError message={error} onRetry={reload} />
      <InlineError message={actionError} onRetry={() => setActionError(null)} />

      {loading && !data ? (
        <div className="flex flex-col gap-3" aria-hidden="true">
          <div className="h-16 w-28 animate-pulse rounded-2xl bg-white/[0.05]" />
          <div className="h-5 w-48 animate-pulse rounded-full bg-white/[0.05]" />
        </div>
      ) : !main ? (
        !error && (
          <div className="flex flex-1 flex-col items-start justify-center gap-3">
            <p className="text-sm text-mist">Chưa có sự kiện nào sắp tới. Thêm một chuyến đi hay buổi hẹn nhé?</p>
            {canWrite && (
              <button type="button" onClick={() => setEditing({})} className="btn-primary">
                <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                Thêm sự kiện
              </button>
            )}
          </div>
        )
      ) : (
        <>
          <MainEvent event={main} onEdit={(e) => setEditing({ event: e })} onDelete={handleDelete} />
          {rest.length > 0 && (
            <ul className="flex flex-col divide-y divide-white/5 border-t border-white/10">
              {rest.slice(0, 4).map((e) => {
                const { Icon, label } = eventKindMeta(e.kind)
                return (
                  <li key={e._id} className="flex min-h-12 items-center gap-3 py-1.5">
                    <Icon className="h-4 w-4 shrink-0 text-gold" aria-label={label} />
                    <span className="min-w-0 flex-1 truncate text-[15px] text-blush">{e.title}</span>
                    <span className="shrink-0 text-sm tabular-nums text-mist">
                      {e.days_left === 0 ? 'hôm nay' : `${e.days_left} ngày`} · {fmt(e.date)}
                    </span>
                    <EventActions event={e} onEdit={(ev) => setEditing({ event: ev })} onDelete={handleDelete} />
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}

      {editing && (
        <Suspense fallback={null}>
          <EventEditor event={editing.event} onClose={() => setEditing(null)} onSubmit={handleSubmit} />
        </Suspense>
      )}
    </div>
  )
}

function MainEvent({ event, onEdit, onDelete }) {
  const { Icon, label } = eventKindMeta(event.kind)
  const isToday = event.days_left === 0
  const spoken = isToday
    ? `Hôm nay là ${event.title}, ${fmt(event.date, 'DD/MM/YYYY')}`
    : `Còn ${event.days_left} ngày tới ${event.title}, ${fmt(event.date)}`
  return (
    <div className="flex items-start gap-4">
      <div className="min-w-0 flex-1" aria-label={spoken} role="group">
        {isToday ? (
          <motion.p
            className="font-display text-5xl leading-none text-gradient-rose"
            animate={{ scale: [1, 1.06, 1] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
            aria-hidden="true"
          >
            Là hôm nay!
          </motion.p>
        ) : (
          <p className="flex items-baseline gap-2" aria-hidden="true">
            <span className="font-display text-6xl lining-nums leading-none text-blush">{event.days_left}</span>
            <span className="text-lg text-mist">ngày</span>
          </p>
        )}
        <p className="mt-3 flex items-center gap-2 text-[15px] text-blush" aria-hidden="true">
          <Icon className="h-4 w-4 shrink-0 text-gold" aria-label={label} />
          <span className="truncate">{event.title}</span>
          <span className="shrink-0 text-mist">· {fmt(event.date)}</span>
        </p>
      </div>
      <EventActions event={event} onEdit={onEdit} onDelete={onDelete} />
    </div>
  )
}
