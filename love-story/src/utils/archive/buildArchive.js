import { API_BASE_URL } from '../api'
import { getTenant, getToken } from '../auth'
import { fetchArchiveData } from '../loveStoryApi'
import { renderArchiveHtml } from './archiveHtml'

const CONCURRENCY = 4
const IMAGE_TRANSFORM = 'w_1200,q_auto,f_jpg'

// URL tải về để nhúng: ảnh Cloudinary thu nhỏ; file cũ (không phải http) qua /load-file.
function downloadUrl(url) {
  if (!/^https?:\/\//.test(url)) {
    const params = new URLSearchParams({ token: getToken() || '', tenant: getTenant() || '' })
    return `${API_BASE_URL}/load-file/${url}?${params}`
  }
  if (url.includes('/image/upload/')) return url.replace('/image/upload/', `/image/upload/${IMAGE_TRANSFORM}/`)
  return url
}

function collectUrls(d) {
  const urls = [
    d.settings.hero_url,
    ...d.chapters.flatMap((c) => [c.image_url, c.voice_url]),
    ...d.gallery.map((g) => g.src_url),
    ...d.bucket.map((b) => b.photo_url),
    ...d.capsules.map((c) => c.voice_url),
  ]
  return [...new Set(urls.filter(Boolean))]
}

const toDataUrl = (blob) =>
  new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result)
    r.onerror = () => reject(r.error)
    r.readAsDataURL(blob)
  })

// Tải dữ liệu + mọi ảnh/âm thanh (song song tối đa 4), nhúng thành một file HTML.
// Một file lỗi thì bỏ file đó, không hỏng cả bản lưu trữ.
export async function buildArchive({ onProgress, signal } = {}) {
  onProgress?.(0, 1, 'Đang lấy dữ liệu…')
  const data = await fetchArchiveData()
  const urls = collectUrls(data)
  const assets = new Map()
  let done = 0
  let cursor = 0
  onProgress?.(0, urls.length, `Đang tải ảnh và giọng nói 0/${urls.length}…`)

  async function worker() {
    while (cursor < urls.length) {
      if (signal?.aborted) throw new DOMException('Đã huỷ', 'AbortError')
      const url = urls[cursor++]
      try {
        const res = await fetch(downloadUrl(url), { signal })
        if (res.ok) assets.set(url, await toDataUrl(await res.blob()))
      } catch (err) {
        if (err?.name === 'AbortError') throw err
      }
      done += 1
      onProgress?.(done, urls.length, `Đang tải ảnh và giọng nói ${done}/${urls.length}…`)
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, urls.length) }, worker))
  if (signal?.aborted) throw new DOMException('Đã huỷ', 'AbortError')

  const html = renderArchiveHtml(data, assets)
  return { blob: new Blob([html], { type: 'text/html;charset=utf-8' }), today: data.today, missing: urls.length - assets.size }
}
