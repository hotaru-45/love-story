import { Suspense, lazy, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Dropdown } from 'antd'
import dayjs from 'dayjs'
import { BookHeart, Camera, Check, MoreHorizontal, Plus, Undo2 } from 'lucide-react'
import SectionHeading from '../ui/SectionHeading'
import InlineError from '../ui/InlineError'
import useResource from '../../hooks/useResource'
import { useDaily } from '../../hooks/dailyContext'
import { useLoveStoryData } from '../../hooks/loveStoryDataContext'
import {
  completeBucketItem,
  createBucketItem,
  deleteBucketItem,
  fetchBucketItems,
  uncompleteBucketItem,
  updateBucketItem,
} from '../../utils/loveStoryApi'
import { BUCKET_CATEGORIES, BUCKET_SUGGESTIONS, bucketCategoryMeta } from '../../data/bucketMeta'
import { responsiveImage } from '../../utils/image'

const BucketCompleteModal = lazy(() => import('./BucketCompleteModal'))

const TITLE_MAX = 120
const EASE = [0.22, 1, 0.36, 1]

function CategoryChip({ category }) {
  const { Icon, label } = bucketCategoryMeta(category)
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/10 px-2.5 py-1 text-xs text-mist">
      <Icon className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
      {label}
    </span>
  )
}

function TodoRow({ item, canWrite, onComplete, onRename, onDelete }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(item.title)

  function submitRename(e) {
    e.preventDefault()
    const t = draft.trim()
    if (t && t !== item.title) onRename(item, t)
    setEditing(false)
  }

  return (
    <div className="flex min-h-14 items-center gap-3 py-1.5">
      <button
        type="button"
        disabled={!canWrite}
        onClick={() => onComplete(item)}
        aria-label={`Đánh dấu đã làm: ${item.title}`}
        className="group flex h-11 w-11 shrink-0 items-center justify-center rounded-full disabled:cursor-not-allowed"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white/30 transition-colors group-hover:border-rose-300 group-hover:bg-rose-500/10">
          <Check className="h-4 w-4 text-rose-300 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
        </span>
      </button>
      {editing ? (
        <form onSubmit={submitRename} className="flex min-w-0 flex-1 gap-2">
          <label htmlFor={`rename-${item._id}`} className="sr-only">
            Sửa tên điều muốn làm
          </label>
          <input
            id={`rename-${item._id}`}
            autoFocus
            value={draft}
            maxLength={TITLE_MAX}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && setEditing(false)}
            className="field min-w-0 flex-1"
          />
          <button type="submit" className="btn-ghost">
            Lưu
          </button>
        </form>
      ) : (
        <>
          <span className="min-w-0 flex-1 text-[15px] text-blush">{item.title}</span>
          <CategoryChip category={item.category} />
          {canWrite && (
            <Dropdown
              trigger={['click']}
              placement="bottomRight"
              menu={{
                items: [
                  { key: 'edit', label: 'Sửa tên' },
                  { key: 'delete', label: 'Xoá', danger: true },
                ],
                onClick: ({ key }) => {
                  if (key === 'edit') {
                    setDraft(item.title)
                    setEditing(true)
                  } else onDelete(item)
                },
              }}
            >
              <button type="button" className="icon-btn text-mist" aria-label={`Tuỳ chọn cho ${item.title}`}>
                <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
              </button>
            </Dropdown>
          )}
        </>
      )}
    </div>
  )
}

function DoneCard({ item, canWrite, onUndo, onOpenStory }) {
  return (
    <li className="flex flex-col gap-3 rounded-2xl bg-[#fbf6ee] p-3 pb-4 text-ink shadow-[0_24px_50px_-28px_rgba(0,0,0,0.85)]">
      <div className="aspect-[4/5] w-full overflow-hidden rounded-xl bg-[#efe2cf]">
        {item.photo ? (
          <img {...responsiveImage(item.photo, '(min-width: 1024px) 350px, (min-width: 640px) 50vw, 100vw')} alt={`Ảnh: ${item.title}`} loading="lazy" decoding="async" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-ink/40">
            <Camera className="h-8 w-8" aria-hidden="true" />
          </div>
        )}
      </div>
      <div className="px-1">
        <p className="font-display text-xl leading-tight text-balance">{item.title}</p>
        <p className="mt-1 text-xs text-ink/70">Đã làm {item.done_at ? dayjs(item.done_at).format('DD/MM/YYYY') : ''}</p>
        {item.done_note && <p className="mt-2 line-clamp-3 font-serif text-sm text-ink/85">{item.done_note}</p>}
        <div className="mt-2 flex flex-wrap gap-1">
          {item.chapter_id && onOpenStory && (
            <button
              type="button"
              onClick={() => onOpenStory(item.chapter_id)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-rose-700 hover:bg-rose-50"
            >
              <BookHeart className="h-4 w-4" aria-hidden="true" /> Xem chương
            </button>
          )}
          {canWrite && (
            <button
              type="button"
              onClick={() => onUndo(item)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm text-ink/70 hover:bg-black/5"
            >
              <Undo2 className="h-4 w-4" aria-hidden="true" /> Bỏ đánh dấu
            </button>
          )}
        </div>
      </div>
    </li>
  )
}

export default function BucketList({ onOpenStory }) {
  const { data, error, loading, reload, setData } = useResource(fetchBucketItems)
  const { status } = useDaily()
  const { addStoryLocal } = useLoveStoryData()
  const canWrite = Boolean(status?.me?.partner)
  const [tab, setTab] = useState('todo')
  const [filter, setFilter] = useState('all')
  const [draft, setDraft] = useState('')
  const [completing, setCompleting] = useState(null)
  const [actionError, setActionError] = useState(null)

  const items = data?.items || []
  const doneCount = items.filter((i) => i.done).length
  const total = items.length
  const visible = items.filter((i) => (tab === 'done' ? i.done : !i.done) && (filter === 'all' || i.category === filter))

  const setItems = (fn) => setData((d) => ({ ...(d || {}), items: fn(d?.items || []) }))

  async function add(title, category) {
    const t = title.trim()
    if (!t) return
    setActionError(null)
    const temp = { _id: `temp-${Date.now()}`, title: t, category, done: false }
    setItems((list) => [...list, temp])
    try {
      const created = await createBucketItem({ title: t, category })
      setItems((list) => list.map((i) => (i._id === temp._id ? created : i)))
    } catch (err) {
      setItems((list) => list.filter((i) => i._id !== temp._id))
      setActionError(err.message || 'Chưa thêm được, thử lại nhé')
    }
  }

  async function handleAdd(e) {
    e.preventDefault()
    const t = draft
    setDraft('')
    await add(t, filter === 'all' ? 'other' : filter)
  }

  async function handleDelete(item) {
    setActionError(null)
    setItems((list) => list.filter((i) => i._id !== item._id))
    try {
      await deleteBucketItem(item._id)
    } catch (err) {
      setItems((list) => [...list, item])
      setActionError(err.message || 'Chưa xoá được, thử lại nhé')
    }
  }

  async function handleRename(item, title) {
    setActionError(null)
    setItems((list) => list.map((i) => (i._id === item._id ? { ...i, title } : i)))
    try {
      const saved = await updateBucketItem({ _id: item._id, title })
      setItems((list) => list.map((i) => (i._id === item._id ? saved : i)))
    } catch (err) {
      setItems((list) => list.map((i) => (i._id === item._id ? item : i)))
      setActionError(err.message || 'Chưa đổi tên được')
    }
  }

  async function handleComplete(values) {
    const { item: saved, chapter } = await completeBucketItem({ _id: completing._id, ...values })
    setItems((list) => list.map((i) => (i._id === saved._id ? saved : i)))
    if (chapter) addStoryLocal(chapter)
  }

  async function handleUndo(item) {
    setActionError(null)
    try {
      const saved = await uncompleteBucketItem(item._id)
      setItems((list) => list.map((i) => (i._id === saved._id ? saved : i)))
    } catch (err) {
      setActionError(err.message || 'Chưa bỏ đánh dấu được')
    }
  }

  const pct = total ? Math.round((doneCount / total) * 100) : 0

  return (
    <section id="bucket" className="relative mx-auto w-full max-w-5xl scroll-mt-24 px-6 py-24">
      <SectionHeading
        art="star"
        eyebrow="Ước mơ chung"
        title="Những điều muốn làm cùng nhau"
        description="Ghi lại những điều muốn cùng làm. Làm xong thì gắn một tấm ảnh, có khi thành luôn một chương kỷ niệm."
      />

      <div className="mt-12 flex flex-col gap-6">
        <div>
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={doneCount}
            aria-label={`Đã làm ${doneCount} trên ${total} điều`}
            className="h-2.5 w-full overflow-hidden rounded-full bg-white/10"
          >
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-rose-500 via-rose-300 to-gold"
              initial={false}
              animate={{ width: `${pct}%` }}
              transition={{ duration: 0.6, ease: EASE }}
            />
          </div>
          <p className="mt-2 text-sm tabular-nums text-mist">
            {doneCount} / {total} điều đã làm
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="tablist" aria-label="Lọc theo trạng thái" className="inline-flex rounded-full bg-white/5 p-1">
            {[
              ['todo', `Chưa làm (${total - doneCount})`],
              ['done', `Đã làm (${doneCount})`],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
                className={`min-h-11 rounded-full px-4 text-sm transition-colors ${
                  tab === key ? 'bg-white/12 font-semibold text-blush' : 'text-mist hover:text-blush'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div role="radiogroup" aria-label="Lọc theo loại" className="flex flex-wrap gap-1.5">
            {[{ key: 'all', label: 'Tất cả' }, ...BUCKET_CATEGORIES].map((c) => (
              <button
                key={c.key}
                type="button"
                role="radio"
                aria-checked={filter === c.key}
                onClick={() => setFilter(c.key)}
                className={`inline-flex min-h-11 items-center gap-1 rounded-full border px-3 text-xs transition-colors ${
                  filter === c.key ? 'border-gold/60 bg-white/10 font-semibold text-blush' : 'border-white/10 text-mist hover:text-blush'
                }`}
              >
                {c.Icon && <c.Icon className="h-3.5 w-3.5" aria-hidden="true" />}
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <InlineError message={error} onRetry={reload} />
        <InlineError message={actionError} onRetry={() => setActionError(null)} />

        {tab === 'todo' ? (
          <div className="surface rounded-[2rem] p-4 sm:p-6">
            {canWrite && (
              <form onSubmit={handleAdd} className="flex gap-2">
                <label htmlFor="bucket-new" className="sr-only">
                  Thêm điều muốn làm
                </label>
                <input
                  id="bucket-new"
                  value={draft}
                  maxLength={TITLE_MAX}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Thêm điều muốn làm…"
                  className="field min-w-0 flex-1"
                />
                <button type="submit" className="btn-primary shrink-0" disabled={!draft.trim()}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Thêm
                </button>
              </form>
            )}

            {loading && !data ? (
              <div className="mt-4 flex flex-col gap-3" aria-hidden="true">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-12 animate-pulse rounded-2xl bg-white/[0.05]" />
                ))}
              </div>
            ) : visible.length === 0 ? (
              total === 0 && canWrite ? (
                <div className="mt-6 text-center">
                  <p className="text-sm text-mist">Chưa có điều nào. Bấm một gợi ý để thêm ngay:</p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    {BUCKET_SUGGESTIONS.map((s) => (
                      <button key={s.title} type="button" onClick={() => add(s.title, s.category)} className="btn-ghost">
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        {s.title}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="mt-6 text-center text-sm text-mist">
                  {total === 0 ? 'Chưa có điều nào trong danh sách.' : 'Không còn điều nào ở mục này.'}
                </p>
              )
            ) : (
              <ul className="mt-3 flex flex-col divide-y divide-white/5">
                <AnimatePresence initial={false}>
                  {visible.map((item) => (
                    <motion.li
                      key={item._id}
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      transition={{ duration: 0.25, ease: EASE }}
                    >
                      <TodoRow
                        item={item}
                        canWrite={canWrite && !String(item._id).startsWith('temp-')}
                        onComplete={setCompleting}
                        onRename={handleRename}
                        onDelete={handleDelete}
                      />
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            )}
          </div>
        ) : visible.length === 0 ? (
          <p className="text-center text-sm text-mist">Chưa làm xong điều nào. Cùng bắt đầu một điều nhé!</p>
        ) : (
          <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((item) => (
              <DoneCard key={item._id} item={item} canWrite={canWrite} onUndo={handleUndo} onOpenStory={onOpenStory} />
            ))}
          </ul>
        )}
      </div>

      {completing && (
        <Suspense fallback={null}>
          <BucketCompleteModal item={completing} onClose={() => setCompleting(null)} onSubmit={handleComplete} />
        </Suspense>
      )}
    </section>
  )
}
