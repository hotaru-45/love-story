import { AnimatePresence, motion } from 'framer-motion'
import { Download } from 'lucide-react'
import useInstallPrompt from '../../hooks/useInstallPrompt'

// Banner nhỏ ở đáy (Android/Chrome) gợi ý cài web lên màn hình chính. Không chặn
// thao tác; "Để sau" ẩn 14 ngày. iOS hướng dẫn trong phần Cài đặt.
export default function InstallPrompt() {
  const { canInstall, isStandalone, dismissed, promptInstall, dismiss } = useInstallPrompt()
  const show = canInstall && !isStandalone && !dismissed

  async function handleInstall() {
    const outcome = await promptInstall()
    if (outcome !== 'accepted') dismiss()
  }

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          role="dialog"
          aria-label="Cài ứng dụng"
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 24, opacity: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="glass fixed inset-x-3 z-40 flex flex-wrap items-center gap-3 rounded-[1.5rem] p-3 pl-4 sm:left-6 sm:right-auto sm:max-w-sm"
          style={{ bottom: 'calc(env(safe-area-inset-bottom) + 7.5rem)' }}
        >
          <img src="pwa-64x64.png" alt="" className="h-10 w-10 shrink-0 rounded-xl" />
          <p className="min-w-[11rem] flex-1 text-sm leading-snug text-blush">
            Cài Love Story lên màn hình chính để mở nhanh và nhận thông báo.
          </p>
          <div className="ml-auto flex shrink-0 items-center gap-1">
            <button type="button" onClick={handleInstall} className="btn-primary !px-4">
              <Download className="h-4 w-4" aria-hidden="true" />
              Cài đặt
            </button>
            <button type="button" onClick={dismiss} className="btn-ghost !px-3">
              Để sau
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
