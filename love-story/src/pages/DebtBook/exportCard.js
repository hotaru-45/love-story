// Xuất tấm thiệp 12×17 cm: ảnh PNG (lưu vào máy) hoặc in qua hộp thoại in của trình duyệt.

export const CARD_FILENAME = 'thiep-chua-tung-gui-24-12-2026.png'

// Cùng bộ font với <link> trong index.html nhưng KHÁC URL (đổi thứ tự family): service
// worker cache font theo URL, và bản của <link> được tải kiểu no-cors (opaque), không
// đọc được bằng fetch(). URL riêng này luôn được tải kiểu CORS.
const FONT_CSS_URL =
  'https://fonts.googleapis.com/css2?family=Great+Vibes&family=Playfair+Display:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Be+Vietnam+Pro:wght@300;400;500;600&display=swap'
// Thiệp chỉ có chữ Việt: bỏ các bộ cyrillic/greek cho ảnh nhẹ và chụp nhanh.
const SUBSETS = new Set(['latin', 'latin-ext', 'vietnamese'])

const isTouch = () => typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches

function toDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result)
    r.onerror = () => reject(r.error)
    r.readAsDataURL(blob)
  })
}

// CSS @font-face với font nhúng sẵn (data URL), đưa thẳng cho html-to-image thay vì để
// nó tự đọc stylesheet khác nguồn (bị chặn, báo lỗi console). Tạo một lần mỗi phiên.
let fontCssPromise
function fontEmbedCSS() {
  fontCssPromise ??= (async () => {
    const css = await (await fetch(FONT_CSS_URL)).text()
    const faces = [...css.matchAll(/\/\*\s*([\w-]+)\s*\*\/\s*(@font-face\s*\{[^}]*\})/g)]
      .filter((m) => SUBSETS.has(m[1]))
      .map((m) => m[2])
    if (!faces.length) throw new Error('no font faces')
    const inlined = await Promise.all(
      faces.map(async (face) => {
        const url = face.match(/url\((https:[^)]+)\)/)?.[1]
        if (!url) return face
        const blob = await (await fetch(url)).blob()
        return face.replace(url, await toDataUrl(blob))
      }),
    )
    return inlined.join('\n')
  })().catch((err) => {
    fontCssPromise = undefined
    throw err
  })
  return fontCssPromise
}

// Co cả khối chữ cho vừa khung 600×850 (lời trên thiệp do anh tự viết, có thể dài).
// Gọi lại sau khi font tải xong và ngay trước khi chụp/in, vì đo bằng font dự phòng sẽ sai.
export function fitCard(card) {
  const inner = card?.querySelector('.debt-print-card__body > div')
  if (!inner) return
  inner.style.transform = ''
  const box = inner.parentElement
  const scale = Math.min(1, box.clientHeight / inner.scrollHeight, box.clientWidth / inner.scrollWidth)
  if (scale < 1) inner.style.transform = `scale(${scale})`
}

// Chụp tấm thiệp thành PNG 1800×2550 (~380 dpi ở 12 cm).
// html-to-image chỉ tải khi bấm nút (chunk riêng, xem vite.config.js).
export async function cardToPngFile(card) {
  let fonts
  try {
    fonts = await fontEmbedCSS()
  } catch {
    throw new Error('Chưa tải được font cho ảnh thiệp, kiểm tra mạng rồi thử lại nhé')
  }
  const { toBlob, toCanvas } = await import('html-to-image')
  await document.fonts.ready
  fitCard(card)
  const options = { backgroundColor: '#ece0c8', fontEmbedCSS: fonts }
  // Safari hay vẽ lần đầu khi font nhúng chưa giải mã xong: chụp mồi một lần nhỏ.
  await toCanvas(card, { ...options, pixelRatio: 0.2 })
  const blob = await toBlob(card, { ...options, pixelRatio: 3 })
  if (!blob) throw new Error('Không tạo được ảnh thiệp')
  return new File([blob], CARD_FILENAME, { type: 'image/png' })
}

// Điện thoại có bảng chia sẻ file → nên dùng (lưu thẳng vào thư viện ảnh).
export const canShareFile = (file) => isTouch() && Boolean(navigator.canShare?.({ files: [file] }))

// Phải gọi ngay trong cú bấm (trình duyệt chỉ cho mở bảng chia sẻ khi có thao tác người dùng).
export async function shareFile(file) {
  try {
    await navigator.share({ files: [file] })
  } catch (err) {
    if (err?.name === 'AbortError') return // tự đóng bảng chia sẻ
    downloadFile(file) // trình duyệt từ chối: tải file
  }
}

export function downloadFile(file) {
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
