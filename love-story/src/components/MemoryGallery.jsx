import { lazy, useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { App as AntdApp, Popconfirm } from 'antd'
import { ImagePlus, Pencil, Trash2, X } from 'lucide-react'
import { getMood } from '../data/moodMeta'
import { useUnlockSystem } from '../hooks/unlockContext'
import { useLoveStoryData } from '../hooks/loveStoryDataContext'
import { responsiveImage } from '../utils/image'
import MemoryViewer from './MemoryViewer'
import LazyMount from './ui/LazyMount'
import SectionHeading from './ui/SectionHeading'
import Portal from './ui/Portal'

const GalleryPhotoEditor = lazy(() => import('./GalleryPhotoEditor'))

const EASE = [0.22, 1, 0.36, 1]

function PhotoLightbox({ photo, onClose, onEdit, onDelete }) {
  const [confirmOpen, setConfirmOpen] = useState(false)

  // Khi Popconfirm đang mở, Escape chỉ đóng Popconfirm chứ không đóng cả lightbox.
  useEffect(() => {
    if (confirmOpen) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, confirmOpen])

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      role="dialog"
      aria-modal="true"
      aria-label={photo.caption || 'Ảnh kỷ niệm'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-night/90 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <button type="button" onClick={onClose} aria-label="Đóng" className="icon-btn glass absolute right-4 top-4">
        <X className="h-5 w-5" aria-hidden="true" />
      </button>

      <motion.figure
        initial={{ scale: 0.96, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.97, opacity: 0 }}
        transition={{ duration: 0.3, ease: EASE }}
        className="flex max-h-full w-full max-w-3xl flex-col overflow-hidden rounded-[1.75rem] bg-plum-900 ring-1 ring-white/10"
        onClick={(e) => e.stopPropagation()}
      >
        <img src={photo.src} alt={photo.caption || ''} className="max-h-[72vh] w-full bg-black object-contain" />
        <figcaption className="flex items-center justify-between gap-3 p-4 sm:px-6">
          <p className="font-display text-lg italic text-blush">{photo.caption}</p>
          <div className="flex shrink-0 gap-1">
            <button type="button" onClick={() => onEdit(photo)} aria-label="Sửa ảnh" className="icon-btn text-mist">
              <Pencil className="h-4 w-4" aria-hidden="true" />
            </button>
            <Popconfirm
              title="Xoá ảnh này?"
              okText="Xoá"
              cancelText="Huỷ"
              okButtonProps={{ danger: true }}
              onOpenChange={setConfirmOpen}
              onConfirm={() => onDelete(photo.id)}
            >
              <button type="button" aria-label="Xoá ảnh" className="icon-btn text-mist hover:!text-rose-400">
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </Popconfirm>
          </div>
        </figcaption>
      </motion.figure>
    </motion.div>
  )
}

// Ô đầu tiên của mỗi 6 ô to gấp đôi — tạo nhịp "bento" thay vì lưới đều tăm tắp.
const tileSpan = (i) => (i % 6 === 0 ? 'col-span-2 row-span-2' : '')

function Tile({ index, onClick, label, children }) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      aria-label={label}
      initial={{ opacity: 0, scale: 0.96 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.5, delay: (index % 6) * 0.05, ease: EASE }}
      className={`group relative overflow-hidden rounded-2xl bg-plum-800 ring-1 ring-white/5 ${tileSpan(index)}`}
    >
      {children}
      <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-night/70 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100" />
    </motion.button>
  )
}

export default function MemoryGallery() {
  const { stories, galleryPhotos, deleteGalleryPhoto } = useLoveStoryData()
  const { message } = AntdApp.useApp()
  const [activeId, setActiveId] = useState(null)
  const [activePhotoId, setActivePhotoId] = useState(null)
  const [editingPhoto, setEditingPhoto] = useState(null)
  const [addingPhoto, setAddingPhoto] = useState(false)
  const { isUnlocked } = useUnlockSystem()
  const visibleStories = stories.filter((s) => !s.locked || isUnlocked(s.id))
  const activeStory = stories.find((s) => s.id === activeId)
  const activePhoto = galleryPhotos.find((p) => p.id === activePhotoId)

  async function handleDeletePhoto(id) {
    try {
      await deleteGalleryPhoto(id)
      setActivePhotoId(null)
      message.success('Đã xoá ảnh')
    } catch (err) {
      message.error(err.message || 'Xoá thất bại')
    }
  }

  return (
    <section id="gallery" className="px-6 py-24 sm:py-32">
      <div className="mx-auto max-w-6xl">
        <SectionHeading
          art="camera"
          eyebrow="Phần III · Album"
          title="Khung hình của chúng mình"
          description="Chạm vào ảnh để phóng to, đọc lại chuyện ngày hôm đó hoặc để lại một ghi chú nhỏ."
        />

        {visibleStories.length > 0 && (
          <div className="mt-14 grid auto-rows-[9rem] grid-cols-2 gap-3 sm:auto-rows-[11rem] sm:grid-cols-3 lg:grid-cols-4">
            {visibleStories.map((story, i) => {
              const theme = getMood(story.mood)
              return (
                <Tile key={story.id} index={i} onClick={() => setActiveId(story.id)} label={`Xem kỷ niệm: ${story.title}`}>
                  {story.image ? (
                    <img
                      {...responsiveImage(
                        story.image,
                        i % 6 === 0
                          ? '(min-width: 1200px) 580px, (min-width: 1024px) 50vw, (min-width: 640px) 66vw, 100vw'
                          : '(min-width: 1200px) 290px, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw',
                      )}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                  ) : (
                    <span className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${theme.gradient}`}>
                      <theme.Icon className="h-10 w-10 text-white/80" strokeWidth={1.25} aria-hidden="true" />
                    </span>
                  )}
                  <span className="absolute inset-x-0 bottom-0 translate-y-2 p-3 text-left font-display text-base leading-tight text-blush opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 sm:text-lg">
                    {story.title}
                  </span>
                </Tile>
              )
            })}
          </div>
        )}

        <div className="mt-20 flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <p className="text-xs uppercase tracking-[0.28em] text-gold">Khoảnh khắc khác</p>
            <h3 className="mt-1 font-display text-3xl text-blush">Những tấm ảnh lẻ</h3>
          </div>
          <button type="button" onClick={() => setAddingPhoto(true)} className="btn-ghost">
            <ImagePlus className="h-4 w-4" aria-hidden="true" />
            Thêm ảnh
          </button>
        </div>

        {galleryPhotos.length > 0 ? (
          <div className="mt-8 columns-2 gap-3 sm:columns-3 lg:columns-4 [&>*]:mb-3">
            {galleryPhotos.map((photo, i) => (
              <motion.button
                key={photo.id}
                type="button"
                onClick={() => setActivePhotoId(photo.id)}
                aria-label={photo.caption ? `Xem ảnh: ${photo.caption}` : 'Xem ảnh'}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.5, delay: (i % 4) * 0.05, ease: EASE }}
                className="group relative block w-full break-inside-avoid overflow-hidden rounded-2xl bg-plum-800 ring-1 ring-white/5"
              >
                <img
                  {...responsiveImage(photo.src, '(min-width: 1200px) 290px, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw')}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                />
                {photo.caption && (
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-night/80 to-transparent p-3 pt-8 text-left text-sm text-blush opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
                    {photo.caption}
                  </span>
                )}
              </motion.button>
            ))}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setAddingPhoto(true)}
            className="mt-8 flex w-full flex-col items-center gap-2 rounded-3xl border border-dashed border-white/15 px-6 py-12 text-mist transition-colors hover:border-rose-300/40 hover:text-blush"
          >
            <ImagePlus className="h-6 w-6" aria-hidden="true" />
            <span className="text-sm">Chưa có ảnh nào — thêm tấm đầu tiên</span>
          </button>
        )}
      </div>

      <Portal>
        <AnimatePresence>
          {activeStory && <MemoryViewer story={activeStory} onClose={() => setActiveId(null)} />}
        </AnimatePresence>

        <AnimatePresence>
          {activePhoto && (
            <PhotoLightbox
              photo={activePhoto}
              onClose={() => setActivePhotoId(null)}
              onEdit={(photo) => {
                setActivePhotoId(null)
                setEditingPhoto(photo)
              }}
              onDelete={handleDeletePhoto}
            />
          )}
        </AnimatePresence>
      </Portal>

      <LazyMount when={addingPhoto}>
        <GalleryPhotoEditor open={addingPhoto} photo={null} onClose={() => setAddingPhoto(false)} />
      </LazyMount>
      <LazyMount when={Boolean(editingPhoto)}>
        <GalleryPhotoEditor open={Boolean(editingPhoto)} photo={editingPhoto} onClose={() => setEditingPhoto(null)} />
      </LazyMount>
    </section>
  )
}
