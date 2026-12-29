import { Suspense, lazy, useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Archive, Feather, Gauge, Lock, Music, Palette, PenLine, X } from 'lucide-react'
import { usePreferences } from '../hooks/preferencesContext'
import { SAVE_NOTES } from '../utils/accountPrefs'
import LazyMount from './ui/LazyMount'
import NotificationToggle from './pwa/NotificationToggle'

const ContentSettingsEditor = lazy(() => import('./ContentSettingsEditor'))
const ArchiveExport = lazy(() => import('./ArchiveExport'))

function Toggle({ icon: Icon, label, description, checked, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center gap-4 rounded-2xl px-4 py-3.5 text-left transition-colors hover:bg-white/5"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/5 text-rose-300">
        <Icon className="h-4.5 w-4.5" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] text-blush">{label}</span>
        {description && <span className="mt-0.5 block text-xs leading-relaxed text-dusk">{description}</span>}
      </span>
      <span
        aria-hidden="true"
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200 ${
          checked ? 'bg-rose-500' : 'bg-white/15'
        }`}
      >
        <span
          className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ease-out ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </span>
    </button>
  )
}

export default function SettingsPanel({ onClose, onOpenStudio, onRelock }) {
  const { music, reducedMotion, performanceMode, accountSave, setMusic, setReducedMotion, setPerformanceMode } = usePreferences()
  const [contentEditorOpen, setContentEditorOpen] = useState(false)
  const [archiveOpen, setArchiveOpen] = useState(false)

  useEffect(() => {
    if (contentEditorOpen || archiveOpen) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, contentEditorOpen, archiveOpen])

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-night/80 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 30, opacity: 0 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md rounded-t-[2rem] bg-plum-900 p-3 pb-[max(1rem,env(safe-area-inset-bottom))] ring-1 ring-white/10 sm:rounded-[2rem] sm:p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-3 pb-2 pt-2">
          <h3 id="settings-title" className="font-display text-2xl text-blush">
            Cài đặt
          </h3>
          <button type="button" onClick={onClose} aria-label="Đóng cài đặt" className="icon-btn text-mist">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col">
          <Toggle icon={Music} label="Nhạc nền" description="Hiện nút phát nhạc ở góc màn hình" checked={music} onChange={setMusic} />
          <Toggle
            icon={Feather}
            label="Giảm hiệu ứng động"
            description="Tắt chuyển động, phù hợp khi dễ chóng mặt"
            checked={reducedMotion}
            onChange={setReducedMotion}
          />
          <Toggle
            icon={Gauge}
            label="Tiết kiệm hiệu năng"
            description="Bớt hiệu ứng mờ kính, mượt hơn trên máy yếu"
            checked={performanceMode}
            onChange={setPerformanceMode}
          />
          <p role="status" className="px-4 pb-1 pt-2 text-xs leading-relaxed text-dusk">{SAVE_NOTES[accountSave]}</p>
          <NotificationToggle />
        </div>

        <div className="mt-3 flex flex-col gap-2 border-t border-white/8 px-1 pt-4">
          <button type="button" onClick={onOpenStudio} className="btn-ghost w-full">
            <Palette className="h-4 w-4" aria-hidden="true" />
            Trang trí: màu, nền, phông chữ
          </button>
          <button type="button" onClick={() => setContentEditorOpen(true)} className="btn-ghost w-full">
            <PenLine className="h-4 w-4" aria-hidden="true" />
            Chỉnh sửa nội dung
          </button>
          <button type="button" onClick={() => setArchiveOpen(true)} className="btn-ghost w-full">
            <Archive className="h-4 w-4" aria-hidden="true" />
            Tải bản lưu trữ
          </button>
          <LazyMount when={archiveOpen}>
            <ArchiveExport open={archiveOpen} onClose={() => setArchiveOpen(false)} />
          </LazyMount>
          <button
            type="button"
            onClick={() => {
              onClose()
              onRelock?.()
            }}
            className="btn-ghost w-full !border-rose-400/30 !text-rose-200 hover:!bg-rose-500/15"
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
            Khoá lại trang
          </button>
        </div>
      </motion.div>

      <AnimatePresence>
        {contentEditorOpen && (
          <Suspense fallback={null}>
            <ContentSettingsEditor onClose={() => setContentEditorOpen(false)} />
          </Suspense>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
