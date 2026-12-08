/* global clients */
// Service worker (vite-plugin-pwa, injectManifest): precache khung app, cache
// font Google + ảnh Cloudinary, và xử lý Web Push. KHÔNG cache /graphql,
// /upload, /load-file — dữ liệu luôn lấy mới từ server.
import { cleanupOutdatedCaches, precacheAndRoute } from 'workbox-precaching'
import { registerRoute } from 'workbox-routing'
import { CacheFirst } from 'workbox-strategies'
import { ExpirationPlugin } from 'workbox-expiration'
import { CacheableResponsePlugin } from 'workbox-cacheable-response'
import { clientsClaim } from 'workbox-core'

self.skipWaiting()
clientsClaim()

precacheAndRoute(self.__WB_MANIFEST)
cleanupOutdatedCaches()

const THIRTY_DAYS = 30 * 24 * 60 * 60
const longLived = (cacheName) =>
  new CacheFirst({
    cacheName,
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({ maxEntries: 200, maxAgeSeconds: THIRTY_DAYS }),
    ],
  })

registerRoute(
  ({ url }) => url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com',
  longLived('google-fonts'),
)
registerRoute(({ url, request }) => url.hostname === 'res.cloudinary.com' && request.destination === 'image', longLived('cloudinary-images'))

// ── Web Push ────────────────────────────────────────────────────────────────
self.addEventListener('push', (event) => {
  let data
  try {
    data = event.data ? event.data.json() : {}
  } catch {
    data = { title: 'Love Story', body: event.data?.text() || '' }
  }
  const title = data.title || 'Love Story'
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || '',
      icon: 'pwa-192x192.png',
      badge: 'pwa-64x64.png',
      tag: data.tag || undefined,
      data: { url: data.url || './' },
    }),
  )
})

// Bấm thông báo: focus tab cùng scope nếu đang mở (và chuyển tới url), không thì mở tab mới.
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = new URL(event.notification.data?.url || './', self.registration.scope).href
  event.waitUntil(
    (async () => {
      const list = await clients.matchAll({ type: 'window', includeUncontrolled: true })
      const existing = list.find((c) => c.url.startsWith(self.registration.scope))
      if (existing) {
        await existing.focus()
        if ('navigate' in existing) await existing.navigate(url).catch(() => {})
        return
      }
      await clients.openWindow(url)
    })(),
  )
})
