import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { KeyRound, PartyPopper } from 'lucide-react'
import { useUnlockSystem } from '../hooks/unlockContext'
import { useLoveStoryData } from '../hooks/loveStoryDataContext'
import Portal from './ui/Portal'

export default function UnlockSystem() {
  const { secretCode, lockedChapterId, stories } = useLoveStoryData()
  const { lastUnlocked, clearToast, unlock, isUnlocked } = useUnlockSystem()
  const [code, setCode] = useState('')
  const [wrong, setWrong] = useState(false)
  const [shakeKey, setShakeKey] = useState(0)

  useEffect(() => {
    if (!lastUnlocked) return
    const id = setTimeout(clearToast, 3500)
    return () => clearTimeout(id)
  }, [lastUnlocked, clearToast])

  const lockedChapter = stories.find((s) => s.id === lockedChapterId)
  const alreadyUnlocked = !lockedChapterId || isUnlocked(lockedChapterId)

  function submitCode(e) {
    e.preventDefault()
    if (lockedChapter && secretCode && code.trim().toLowerCase() === secretCode) {
      unlock(lockedChapterId, lockedChapter.title)
      setCode('')
      setWrong(false)
    } else {
      setWrong(true)
      setShakeKey((k) => k + 1)
    }
  }

  return (
    <>
      {!alreadyUnlocked && (
        <details className="surface group mx-auto w-full max-w-md rounded-3xl">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-center gap-2 px-5 text-sm text-mist transition-colors hover:text-blush [&::-webkit-details-marker]:hidden">
            <KeyRound className="h-4 w-4 text-gold" aria-hidden="true" />
            Bạn biết mã bí mật?
          </summary>
          <form onSubmit={submitCode} className="px-5 pb-5" noValidate>
            <label htmlFor="secret-code" className="sr-only">
              Mã bí mật
            </label>
            <div key={shakeKey} className={`flex gap-2 ${wrong ? 'animate-shake' : ''}`}>
              <input
                id="secret-code"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value)
                  setWrong(false)
                }}
                placeholder="Nhập mã bí mật..."
                autoComplete="off"
                aria-invalid={wrong}
                aria-describedby={wrong ? 'secret-code-error' : undefined}
                className="field"
              />
              <button type="submit" className="btn-primary shrink-0 px-5" disabled={!code.trim()}>
                Mở khoá
              </button>
            </div>
            {wrong && (
              <p id="secret-code-error" role="alert" className="mt-2 pl-4 text-sm text-rose-300">
                Chưa đúng rồi, thử lại nha.
              </p>
            )}
          </form>
        </details>
      )}

      <Portal>
      <AnimatePresence>
        {lastUnlocked && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: -24, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: -24, x: '-50%' }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="glass fixed left-1/2 top-20 z-[60] flex max-w-[92vw] items-center gap-3 rounded-full py-2.5 pl-2.5 pr-5 text-sm text-blush shadow-2xl"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-gold to-rose-400 text-night">
              <PartyPopper className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="truncate">
              Đã mở khoá: <strong className="font-medium">{lastUnlocked.label}</strong>
            </span>
          </motion.div>
        )}
      </AnimatePresence>
      </Portal>
    </>
  )
}
