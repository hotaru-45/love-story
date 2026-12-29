import { useCallback, useEffect, useRef, useState } from 'react'
import { LOGIN_EVENT, getUserId } from '../utils/auth'
import { fetchPreferences, savePreferences } from '../utils/loveStoryApi'
import { claimPrefs, markSaved, mergeAccount } from '../utils/accountPrefs'

const SAVE_DELAY = 600
const REFRESH_GAP = 60_000

// Giữ cài đặt trên máy khớp với tài khoản: lấy về khi mở web, đăng nhập hoặc quay
// lại tab; gửi lên sau khi đổi. Mất mạng thì mục chưa gửi nằm lại trong `prefs.unsaved`.
// Trả về 'ok' | 'failed' | 'device' (tài khoản xem, không lưu lên server).
export function useAccountPrefs(prefs, setPrefs, defaults) {
  const { unsaved } = prefs
  // Chỉ gửi sau khi đã đối chiếu với đúng tài khoản này.
  const [account, setAccount] = useState(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const saves = useRef(0)
  const lastPull = useRef(0)

  const update = useRef(setPrefs)
  useEffect(() => {
    update.current = setPrefs
  })

  const pull = useCallback(async () => {
    const userId = getUserId()
    if (!userId) return
    lastPull.current = Date.now()
    update.current((prev) => claimPrefs(prev, userId, defaults))
    try {
      let remote
      let savesBefore
      // Có mục lưu xong trong lúc chờ thì câu trả lời có thể đã cũ: hỏi lại.
      do {
        savesBefore = saves.current
        remote = await fetchPreferences()
        if (getUserId() !== userId) return
      } while (saves.current !== savesBefore)
      update.current((prev) => mergeAccount(prev, userId, remote, defaults))
      setAccount({ userId, canSave: remote.can_save })
      setAttempt((n) => n + 1)
    } catch {
      // Chưa hỏi được thì dùng bản trên máy; lần quay lại tab sau hỏi tiếp.
      lastPull.current = 0
    }
  }, [defaults])

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastPull.current > REFRESH_GAP) pull()
    }
    const retry = () => pull()
    refresh()
    window.addEventListener(LOGIN_EVENT, retry)
    window.addEventListener('online', retry)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.removeEventListener(LOGIN_EVENT, retry)
      window.removeEventListener('online', retry)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [pull])

  useEffect(() => {
    if (!unsaved || !account?.canSave) return
    const timer = setTimeout(async () => {
      if (getUserId() !== account.userId) return
      try {
        await savePreferences(unsaved)
        saves.current += 1
        update.current((prev) => (prev.owner === account.userId ? markSaved(prev, unsaved) : prev))
        setFailed(false)
      } catch {
        setFailed(true)
      }
    }, SAVE_DELAY)
    return () => clearTimeout(timer)
  }, [unsaved, account, attempt])

  if (account && !account.canSave) return 'device'
  return failed && unsaved ? 'failed' : 'ok'
}
