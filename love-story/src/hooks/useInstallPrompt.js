import { useCallback, useState, useSyncExternalStore } from 'react'

// Sự kiện beforeinstallprompt bắn rất sớm (lúc tải trang), trước khi component
// nào kịp mount → bắt ngay khi module này được import (xem main.jsx) và giữ lại.
const DISMISS_KEY = 'love-story-install-dismissed-at'
const DISMISS_MS = 14 * 24 * 60 * 60 * 1000

let deferred = null
const listeners = new Set()
const emit = () => listeners.forEach((l) => l())

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferred = e
    emit()
  })
  window.addEventListener('appinstalled', () => {
    deferred = null
    emit()
  })
}

const subscribe = (l) => {
  listeners.add(l)
  return () => listeners.delete(l)
}
const getDeferred = () => deferred

export const isIOS = () =>
  typeof navigator !== 'undefined' &&
  (/iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1))

export const isStandalone = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true)

function readDismissed() {
  const at = Number(localStorage.getItem(DISMISS_KEY) || 0)
  return Boolean(at) && Date.now() - at < DISMISS_MS
}

export default function useInstallPrompt() {
  const event = useSyncExternalStore(subscribe, getDeferred, () => null)
  const [dismissed, setDismissed] = useState(readDismissed)

  const promptInstall = useCallback(async () => {
    if (!deferred) return 'dismissed'
    const e = deferred
    deferred = null
    emit()
    e.prompt()
    const { outcome } = await e.userChoice
    return outcome
  }, [])

  const dismiss = useCallback(() => {
    localStorage.setItem(DISMISS_KEY, String(Date.now()))
    setDismissed(true)
  }, [])

  return {
    canInstall: Boolean(event),
    isIOS: isIOS(),
    isStandalone: isStandalone(),
    promptInstall,
    dismiss,
    dismissed,
  }
}
