import { useCallback, useEffect, useState } from 'react'
import { fetchPushPublicKey, removePushSubscription, savePushSubscription } from '../utils/loveStoryApi'

const supported =
  typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

function urlBase64ToUint8Array(base64) {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4)
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}

// Service worker chỉ có ở bản build (dev không đăng ký) → chờ tối đa 8 giây.
function swReady() {
  return Promise.race([
    navigator.serviceWorker.ready,
    new Promise((_, reject) => setTimeout(() => reject(new Error('Service worker chưa sẵn sàng, tải lại trang rồi thử lại nhé')), 8000)),
  ])
}

const subToInput = (sub) => {
  const json = sub.toJSON()
  return { endpoint: json.endpoint, p256dh: json.keys.p256dh, auth: json.keys.auth }
}

// Gọi TRƯỚC khi xoá token lúc đăng xuất: máy này thôi nhận thông báo của tài
// khoản vừa thoát (không thì người dùng sau trên cùng trình duyệt vẫn nhận).
export async function unlinkPushOnLogout() {
  if (!supported) return
  try {
    const reg = await navigator.serviceWorker.getRegistration()
    const sub = await reg?.pushManager.getSubscription()
    if (!sub) return
    await Promise.race([removePushSubscription(sub.endpoint), new Promise((r) => setTimeout(r, 3000))]).catch(() => {})
    await sub.unsubscribe().catch(() => {})
  } catch {
    // bỏ qua: đăng xuất không được kẹt vì thông báo
  }
}

export default function usePushSubscription() {
  const [permission, setPermission] = useState(supported ? Notification.permission : 'unsupported')
  const [subscribed, setSubscribed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!supported) return
    let alive = true
    navigator.serviceWorker
      .getRegistration()
      .then((reg) => reg?.pushManager.getSubscription())
      .then((sub) => {
        if (!alive) return
        setSubscribed(Boolean(sub))
        // Gắn lại máy này với tài khoản đang đăng nhập (phòng khi đổi người dùng).
        if (sub) savePushSubscription(subToInput(sub)).catch(() => {})
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

  // Chỉ gọi từ handler khi người dùng bật Switch (trình duyệt yêu cầu thao tác của người dùng).
  const subscribe = useCallback(async () => {
    setBusy(true)
    setError(null)
    try {
      const result = await Notification.requestPermission()
      setPermission(result)
      if (result !== 'granted') return
      const key = await fetchPushPublicKey()
      if (!key) throw new Error('Máy chủ chưa bật thông báo đẩy')
      const reg = await swReady()
      const sub =
        (await reg.pushManager.getSubscription()) ||
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(key) }))
      await savePushSubscription(subToInput(sub))
      setSubscribed(true)
    } catch (err) {
      setError(err.message || 'Chưa bật được thông báo')
    } finally {
      setBusy(false)
    }
  }, [])

  const unsubscribe = useCallback(async () => {
    setBusy(true)
    setError(null)
    try {
      const reg = await navigator.serviceWorker.getRegistration()
      const sub = await reg?.pushManager.getSubscription()
      if (sub) {
        await removePushSubscription(sub.endpoint).catch(() => {})
        await sub.unsubscribe()
      }
      setSubscribed(false)
    } catch (err) {
      setError(err.message || 'Chưa tắt được thông báo')
    } finally {
      setBusy(false)
    }
  }, [])

  return { supported, permission, subscribed, busy, subscribe, unsubscribe, error }
}
