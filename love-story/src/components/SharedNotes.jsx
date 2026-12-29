import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { App as AntdApp } from 'antd'
import { Check, Pencil, Pin, PinOff, Send, StickyNote, Trash2, Undo2, X } from 'lucide-react'
import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import 'dayjs/locale/vi'
import { useDaily } from '../hooks/dailyContext'
import { useLoveStoryData } from '../hooks/loveStoryDataContext'
import SectionHeading from './ui/SectionHeading'
import Portal from './ui/Portal'

dayjs.extend(relativeTime)
dayjs.locale('vi')

const MAX = 1000
const EASE = [0.22, 1, 0.36, 1]

// Giấy sáng + mực tối → tương phản cao (> 10:1), không phụ thuộc nền tối của trang.
const PAPERS = {
  rose: { label: 'Hồng', bg: '#fde2e7', dot: '#fb7185' },
  gold: { label: 'Vàng', bg: '#fbefd0', dot: '#e6c48a' },
  lilac: { label: 'Tím', bg: '#ece4fb', dot: '#a78bfa' },
  mint: { label: 'Xanh lá', bg: '#dff3e8', dot: '#4ade80' },
  sky: { label: 'Xanh trời', bg: '#e0eefb', dot: '#60a5fa' },
}
const COLOR_KEYS = Object.keys(PAPERS)

// Nghiêng nhẹ cố định theo id để bảng trông như dán tay, không nhảy khi re-render.
function tilt(id) {
  let h = 0
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) | 0
  return ((Math.abs(h) % 5) - 2) * 0.6
}

function ColorPicker({ value, onChange, name }) {
  return (
    <div role="radiogroup" aria-label="Màu giấy" className="flex items-center gap-1">
      {COLOR_KEYS.map((key) => (
        <button
          key={key}
          type="button"
          role="radio"
          aria-checked={value === key}
          aria-label={PAPERS[key].label}
          onClick={() => onChange(key)}
          className="flex h-11 w-9 items-center justify-center"
          name={name}
        >
          <span
            className={`h-6 w-6 rounded-full transition-transform ${value === key ? 'scale-110 ring-2 ring-blush ring-offset-2 ring-offset-plum-900' : ''}`}
            style={{ background: PAPERS[key].bg }}
          />
        </button>
      ))}
    </div>
  )
}

function Composer() {
  const { addNote } = useDaily()
  const { message } = AntdApp.useApp()
  const [content, setContent] = useState('')
  const [color, setColor] = useState('rose')
  const [saving, setSaving] = useState(false)
  const canWrite = true

  async function submit(e) {
    e?.preventDefault()
    if (!content.trim() || saving) return
    setSaving(true)
    try {
      await addNote({ content: content.trim(), color })
      setContent('')
    } catch (err) {
      message.error(err.message || 'Chưa dán được note')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="surface mx-auto mt-14 max-w-2xl rounded-[2rem] p-4 sm:p-5">
      <label htmlFor="note-composer" className="sr-only">
        Note mới
      </label>
      <textarea
        id="note-composer"
        value={content}
        onChange={(e) => setContent(e.target.value.slice(0, MAX))}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) submit(e)
        }}
        rows={3}
        placeholder="Viết gì đó cho người kia…"
        title="Ctrl + Enter để dán nhanh"
        disabled={!canWrite}
        className="w-full resize-none rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-base leading-relaxed text-blush placeholder:text-dusk focus:border-rose-300/50 focus:outline-none focus:ring-4 focus:ring-rose-400/15"
      />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <ColorPicker value={color} onChange={setColor} name="new-note-color" />
        <div className="flex items-center gap-3">
          <span className={`text-xs lining-nums ${content.length > MAX * 0.9 ? 'text-rose-300' : 'text-dusk'}`}>
            {content.length}/{MAX}
          </span>
          <button type="submit" disabled={!content.trim() || saving || !canWrite} className="btn-primary">
            <Send className="h-4 w-4" aria-hidden="true" />
            {saving ? 'Đang dán…' : 'Dán lên bảng'}
          </button>
        </div>
      </div>
    </form>
  )
}

function NoteCard({ note, isMine, onDeleted }) {
  const { editNote, togglePin, removeNote } = useDaily()
  const { message } = AntdApp.useApp()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(note.content)
  const [draftColor, setDraftColor] = useState(note.color)
  const [saving, setSaving] = useState(false)
  const paper = PAPERS[note.color] || PAPERS.rose
  const edited = note.updated_at && note.created_at && note.updated_at !== note.created_at

  function startEdit() {
    setDraft(note.content)
    setDraftColor(note.color)
    setEditing(true)
  }

  async function save() {
    if (!draft.trim()) return
    setSaving(true)
    try {
      await editNote({ _id: note._id, content: draft.trim(), color: draftColor })
      setEditing(false)
    } catch (err) {
      message.error(err.message || 'Chưa lưu được')
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    try {
      const undo = await removeNote(note)
      onDeleted(undo)
    } catch (err) {
      message.error(err.message || 'Chưa xoá được')
    }
  }

  async function pin() {
    try {
      await togglePin(note)
    } catch (err) {
      message.error(err.message || 'Chưa ghim được')
    }
  }

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 16, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1, rotate: editing ? 0 : tilt(note._id) }}
      exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.18 } }}
      transition={{ duration: 0.4, ease: EASE }}
      className="group relative mb-4 break-inside-avoid rounded-2xl p-5 pt-6 text-ink shadow-[0_18px_40px_-20px_rgba(0,0,0,0.8)]"
      style={{ background: paper.bg }}
    >
      {note.pinned && (
        <span className="absolute -top-2 left-1/2 flex h-6 w-6 -translate-x-1/2 items-center justify-center rounded-full bg-rose-600 text-white shadow" aria-label="Đã ghim">
          <Pin className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true" />
        </span>
      )}

      {editing ? (
        <div>
          <label htmlFor={`edit-${note._id}`} className="sr-only">
            Sửa note
          </label>
          <textarea
            id={`edit-${note._id}`}
            value={draft}
            onChange={(e) => setDraft(e.target.value.slice(0, MAX))}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) save()
              if (e.key === 'Escape') setEditing(false)
            }}
            rows={4}
            autoFocus
            className="w-full resize-none rounded-xl border border-ink/15 bg-white/60 px-3 py-2 text-[15px] leading-relaxed text-ink focus:outline-none focus:ring-2 focus:ring-rose-500/40"
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <div className="rounded-full bg-ink/80 px-1">
              <ColorPicker value={draftColor} onChange={setDraftColor} name={`color-${note._id}`} />
            </div>
            <div className="flex gap-1">
              <button type="button" onClick={() => setEditing(false)} aria-label="Huỷ sửa" className="icon-btn !text-ink hover:!bg-ink/10">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
              <button type="button" onClick={save} disabled={saving || !draft.trim()} aria-label="Lưu note" className="icon-btn !bg-rose-600 !text-white hover:!bg-rose-700 disabled:opacity-50">
                <Check className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <p className="whitespace-pre-line break-words font-display text-xl leading-snug">{note.content}</p>
      )}

      <footer className="mt-4 flex items-center justify-between gap-2 border-t border-ink/10 pt-3">
        <p className="min-w-0 text-xs text-ink/70">
          <span className="font-medium text-ink">{note.author_name || 'Ẩn danh'}</span>
          <span aria-hidden="true"> · </span>
          <time dateTime={note.created_at} title={dayjs(note.created_at).format('HH:mm DD/MM/YYYY')}>
            {dayjs(note.created_at).fromNow()}
          </time>
          {edited && <span> · đã sửa</span>}
        </p>
        {!editing && (
          <div className="-mr-2 flex shrink-0">
            <button
              type="button"
              onClick={pin}
              aria-label={note.pinned ? 'Bỏ ghim' : 'Ghim lên đầu'}
              aria-pressed={note.pinned}
              className="icon-btn h-10 w-10 !text-ink/70 hover:!bg-ink/10 hover:!text-ink"
            >
              {note.pinned ? <PinOff className="h-4 w-4" aria-hidden="true" /> : <Pin className="h-4 w-4" aria-hidden="true" />}
            </button>
            {isMine && (
              <>
                <button type="button" onClick={startEdit} aria-label="Sửa note" className="icon-btn h-10 w-10 !text-ink/70 hover:!bg-ink/10 hover:!text-ink">
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                </button>
                <button type="button" onClick={remove} aria-label="Xoá note" className="icon-btn h-10 w-10 !text-ink/70 hover:!bg-rose-600/15 hover:!text-rose-700">
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </>
            )}
          </div>
        )}
      </footer>
    </motion.article>
  )
}

// Xoá xong hiện thanh "Hoàn tác" 6 giây thay vì hỏi "Bạn có chắc?".
function UndoToast({ undo, onDone }) {
  const { message } = AntdApp.useApp()
  const timer = useRef(null)
  useEffect(() => {
    if (!undo) return
    timer.current = setTimeout(onDone, 6000)
    return () => clearTimeout(timer.current)
  }, [undo, onDone])

  return (
    <Portal>
      <AnimatePresence>
        {undo && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: 20, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: 20, x: '-50%' }}
            className="glass fixed bottom-24 left-1/2 z-[60] flex items-center gap-3 rounded-full py-2 pl-5 pr-2 text-sm text-blush shadow-2xl"
          >
            {undo.length > 1 ? `Đã xoá ${undo.length} note` : 'Đã xoá note'}
            <button
              type="button"
              onClick={async () => {
                clearTimeout(timer.current)
                onDone()
                try {
                  await Promise.all(undo.map((fn) => fn()))
                } catch (err) {
                  message.error(err.message || 'Không hoàn tác được')
                }
              }}
              className="btn-ghost !min-h-10 !py-1.5"
            >
              <Undo2 className="h-4 w-4" aria-hidden="true" />
              Hoàn tác
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </Portal>
  )
}

export default function SharedNotes() {
  const { notes, status } = useDaily()
  const { coupleInfo } = useLoveStoryData()
  const [undo, setUndo] = useState(null)
  const clearUndo = useCallback(() => setUndo(null), [])
  const myId = status?.me?._id

  return (
    <section id="notes" className="relative px-6 py-24 sm:py-32">
      <div className="mx-auto max-w-6xl">
        <SectionHeading
          art="memo"
          eyebrow="Góc chung · Note"
          title="Những điều muốn nói với nhau"
          description={`Bảng note chung của ${coupleInfo.person1 || 'anh'} và ${coupleInfo.person2 || 'em'} — viết gì cũng được, người kia sẽ thấy ngay.`}
        />

        <Composer />

        {notes.length === 0 ? (
          <div className="mx-auto mt-12 flex max-w-sm flex-col items-center gap-3 text-center text-mist">
            <StickyNote className="h-8 w-8 text-dusk" aria-hidden="true" />
            <p>Bảng còn trống. Dán note đầu tiên đi!</p>
          </div>
        ) : (
          <div className="mt-12 columns-1 gap-4 sm:columns-2 lg:columns-3">
            <AnimatePresence initial={false}>
              {notes.map((note) => (
                <NoteCard
                  key={note._id}
                  note={note}
                  isMine={Boolean(myId) && note.author_id === myId}
                  onDeleted={(fn) => setUndo((prev) => [...(prev || []), fn])}
                />
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      <UndoToast undo={undo} onDone={clearUndo} />
    </section>
  )
}
