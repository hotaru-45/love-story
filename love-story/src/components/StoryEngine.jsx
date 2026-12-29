import { lazy, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { App as AntdApp, Modal, Dropdown, Button } from 'antd'
import { ExclamationCircleFilled } from '@ant-design/icons'
import { ArrowRight, Lock, MoreHorizontal, Pencil, Plus, Rewind, Sparkles, Trash2 } from 'lucide-react'
import { getMood } from '../data/moodMeta'
import { useUnlockSystem } from '../hooks/unlockContext'
import { useLoveStoryData } from '../hooks/loveStoryDataContext'
import { responsiveImage } from '../utils/image'
import LazyMount from './ui/LazyMount'
import Art from './ui/Art'
import SectionHeading from './ui/SectionHeading'
import MoodChip from './ui/MoodChip'

const StoryChapterEditor = lazy(() => import('./StoryChapterEditor'))

const EASE = [0.22, 1, 0.36, 1]

function StoryChapterCard({ story, index, onOpen, onEdit, onDelete }) {
  const theme = getMood(story.mood)
  const { isUnlocked } = useUnlockSystem()
  const [revealed, setRevealed] = useState(false)
  const [rewinding, setRewinding] = useState(false)

  const locked = story.locked && !isUnlocked(story.id)
  const chapterNumber = String(index + 1).padStart(2, '0')
  const reversed = index % 2 === 1

  const menuItems = [
    { key: 'edit', label: 'Sửa chương', icon: <Pencil className="h-4 w-4" /> },
    { key: 'delete', label: 'Xoá chương', icon: <Trash2 className="h-4 w-4" />, danger: true },
  ]

  return (
    <motion.article
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-100px' }}
      transition={{ duration: 0.8, ease: EASE }}
      className={`group relative grid items-center gap-6 md:grid-cols-12 md:gap-10 ${reversed ? 'md:[direction:rtl]' : ''}`}
    >
      {/* Ảnh */}
      <div
        onPointerDown={() => !locked && setRewinding(true)}
        onPointerUp={() => setRewinding(false)}
        onPointerLeave={() => setRewinding(false)}
        onPointerCancel={() => setRewinding(false)}
        className="relative aspect-[4/3] w-full select-none overflow-hidden rounded-[1.75rem] md:col-span-7 md:[direction:ltr]"
      >
        {story.image ? (
          <img
            {...responsiveImage(story.image, '(min-width: 1200px) 660px, (min-width: 768px) 56vw, 100vw')}
            alt={locked ? '' : story.title}
            loading={index === 0 ? 'eager' : 'lazy'}
            decoding="async"
            draggable={false}
            className={`h-full w-full object-cover transition-[transform,filter] duration-[900ms] ease-out group-hover:scale-[1.04] ${
              rewinding ? 'rewind-filter' : ''
            } ${locked ? 'scale-110 blur-xl brightness-50' : ''}`}
          />
        ) : (
          <div
            className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${theme.gradient} ${
              locked ? 'blur-md brightness-50' : ''
            }`}
          >
            <theme.Icon className="h-16 w-16 text-white/80" strokeWidth={1.25} aria-hidden="true" />
          </div>
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-night/60 via-transparent to-transparent" />
        <div className="pointer-events-none absolute inset-0 rounded-[1.75rem] ring-1 ring-inset ring-white/10" />

        <AnimatePresence>
          {rewinding && (
            <motion.span
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="glass absolute bottom-4 left-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-blush"
            >
              <Rewind className="h-3.5 w-3.5" aria-hidden="true" />
              Đang tua lại ký ức...
            </motion.span>
          )}
        </AnimatePresence>

        {locked && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full border border-white/20 bg-night/40 backdrop-blur">
              <Lock className="h-6 w-6 text-gold" aria-hidden="true" />
            </span>
            <p className="text-sm text-blush">Chương bí mật</p>
          </div>
        )}
      </div>

      {/* Nội dung */}
      <div className="relative md:col-span-5 md:[direction:ltr]">
        <div className="mb-4 flex items-center gap-4">
          <span className="font-display text-6xl font-medium lining-nums leading-none text-white/10 sm:text-7xl" aria-hidden="true">
            {chapterNumber}
          </span>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs uppercase tracking-[0.28em] text-gold">Chương {chapterNumber}</span>
            {!locked && story.date && <span className="text-sm text-dusk">{story.date}</span>}
          </div>

          <div className="ml-auto">
            <Dropdown
              trigger={['click']}
              placement="bottomRight"
              menu={{
                items: menuItems,
                onClick: ({ key }) => (key === 'edit' ? onEdit(story) : onDelete(story)),
              }}
            >
              <button type="button" aria-label={`Tuỳ chọn chương ${index + 1}`} className="icon-btn text-dusk">
                <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
              </button>
            </Dropdown>
          </div>
        </div>

        {locked ? (
          <div className="space-y-3">
            <h3 className="font-display text-3xl text-blush/60">Còn bị khoá</h3>
            <p className="text-[15px] leading-relaxed text-mist">
              Có một cách để mở chương này — hãy để ý những chi tiết nhỏ trên đường đi.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <MoodChip mood={story.mood} />
            <h3 className="font-display text-3xl font-medium leading-tight text-blush text-balance sm:text-4xl">
              {story.title}
            </h3>
            <p className="line-clamp-4 text-[15px] leading-relaxed text-mist">{story.content}</p>

            <AnimatePresence initial={false}>
              {revealed && story.hiddenThought && (
                <motion.blockquote
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.35, ease: EASE }}
                  className="overflow-hidden"
                >
                  <p className="border-l-2 border-gold/60 py-1 pl-4 font-display text-lg italic leading-snug text-gold-soft">
                    {story.hiddenThought}
                  </p>
                </motion.blockquote>
              )}
            </AnimatePresence>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <button type="button" onClick={() => onOpen(index)} className="btn-primary">
                Đọc trọn chương
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              {story.hiddenThought && (
                <button
                  type="button"
                  onClick={() => setRevealed((r) => !r)}
                  aria-expanded={revealed}
                  className="btn-ghost"
                >
                  <Sparkles className="h-4 w-4 text-gold" aria-hidden="true" />
                  {revealed ? 'Ẩn suy nghĩ' : 'Suy nghĩ ẩn'}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </motion.article>
  )
}

function DeleteChapterModal({ story, onCancel, onConfirm }) {
  const [deleting, setDeleting] = useState(false)

  async function handleConfirm() {
    setDeleting(true)
    try {
      await onConfirm(story.id)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <Modal
      open={Boolean(story)}
      onCancel={deleting ? undefined : onCancel}
      closable={!deleting}
      mask={{ closable: !deleting }}
      footer={null}
      width={400}
      centered
      destroyOnHidden
    >
      <div className="flex flex-col items-center gap-3 py-1 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-rose-600">
          <ExclamationCircleFilled className="text-2xl" />
        </span>
        <h3 className="text-lg font-semibold text-gray-900">Xoá chương này?</h3>
        <p className="text-sm text-gray-600">
          Chương <span className="font-medium text-gray-800">&ldquo;{story?.title}&rdquo;</span> sẽ bị xoá vĩnh
          viễn. Hành động này không thể hoàn tác.
        </p>
        <div className="mt-3 flex w-full gap-3">
          <Button block size="large" onClick={onCancel} disabled={deleting}>
            Giữ lại
          </Button>
          <Button block size="large" danger type="primary" loading={deleting} onClick={handleConfirm}>
            Xoá chương
          </Button>
        </div>
      </div>
    </Modal>
  )
}

export default function StoryEngine({ onOpen }) {
  const { stories, deleteStory } = useLoveStoryData()
  const { message } = AntdApp.useApp()
  const [editing, setEditing] = useState(null)
  const [adding, setAdding] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)

  async function handleDelete(id) {
    try {
      await deleteStory(id)
      message.success('Đã xoá chương')
      setDeleteTarget(null)
    } catch (err) {
      message.error(err.message || 'Xoá thất bại')
    }
  }

  return (
    <section id="story-engine" className="relative px-6 py-24 sm:py-32">
      <div className="mx-auto max-w-6xl">
        <SectionHeading
          art="book"
          eyebrow="Phần I · Chuyện kể"
          title="Từng chương của hai đứa"
          description="Mỗi chương là một mảnh ký ức. Giữ ảnh để tua lại khoảnh khắc, mở suy nghĩ ẩn để đọc điều chưa nói."
        >
          <button type="button" onClick={() => setAdding(true)} className="btn-ghost mt-3">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Thêm chương mới
          </button>
        </SectionHeading>

        {stories.length === 0 ? (
          <div className="surface mx-auto mt-16 max-w-md rounded-[2rem] px-8 py-12 text-center">
            <Art name="bear" className="mx-auto mb-4 h-24 w-24" />
            <p className="font-display text-2xl text-blush">Chưa có chương nào</p>
            <p className="mt-2 text-sm text-mist">Viết chương đầu tiên cho câu chuyện của hai người.</p>
            <button type="button" onClick={() => setAdding(true)} className="btn-primary mt-6">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Viết chương đầu tiên
            </button>
          </div>
        ) : (
          <div className="mt-16 flex flex-col gap-20 sm:mt-20 sm:gap-28">
            {stories.map((story, idx) => (
              <StoryChapterCard
                key={story.id}
                story={story}
                index={idx}
                onOpen={onOpen}
                onEdit={setEditing}
                onDelete={setDeleteTarget}
              />
            ))}
          </div>
        )}
      </div>

      <LazyMount when={adding}>
        <StoryChapterEditor open={adding} story={null} onClose={() => setAdding(false)} />
      </LazyMount>
      <LazyMount when={Boolean(editing)}>
        <StoryChapterEditor open={Boolean(editing)} story={editing} onClose={() => setEditing(null)} />
      </LazyMount>
      <DeleteChapterModal story={deleteTarget} onCancel={() => setDeleteTarget(null)} onConfirm={handleDelete} />
    </section>
  )
}
