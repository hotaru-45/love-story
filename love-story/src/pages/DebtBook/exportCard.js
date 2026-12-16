// Xuất tấm thiệp 12×17 cm: ảnh PNG (lưu vào máy) hoặc in qua hộp thoại in của trình duyệt.

export const CARD_FILENAME = 'thiep-chua-tung-gui-24-12-2026.png'

const isTouch = () => typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches

// Chụp node thành PNG. pixelRatio 3 → 1800×2550 px, đủ nét (~380 dpi ở 12 cm).
// html-to-image chỉ tải khi bấm nút, không nằm trong gói của trang.
export async function cardToPngBlob(node) {
  const { toBlob } = await import('html-to-image')
  await document.fonts.ready
  const blob = await toBlob(node, { pixelRatio: 3, backgroundColor: '#ece0c8' })
  if (!blob) throw new Error('Không tạo được ảnh thiệp')
  return blob
}

// Điện thoại: mở bảng chia sẻ để "Lưu hình ảnh" vào thư viện. Máy tính: tải file.
export async function saveBlob(blob, filename = CARD_FILENAME) {
  const file = new File([blob], filename, { type: 'image/png' })
  if (isTouch() && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return
    } catch (err) {
      if (err?.name === 'AbortError') return // người dùng tự đóng bảng chia sẻ
      // trình duyệt từ chối chia sẻ: rơi xuống tải file
    }
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

// Mở hộp thoại in; resolve khi hộp thoại đóng, để gỡ bản in khỏi trang.
// Máy tính: print() chặn tới khi đóng hộp thoại rồi bắn afterprint. iPhone: print()
// không chặn và afterprint không chắc có, nên có hạn chờ dự phòng (trang in đã được
// chụp lúc gọi print()).
export function printCard() {
  return new Promise((resolve) => {
    let timer
    const done = () => {
      window.removeEventListener('afterprint', done)
      clearTimeout(timer)
      resolve()
    }
    window.addEventListener('afterprint', done)
    window.print()
    timer = setTimeout(done, 1500)
  })
}
