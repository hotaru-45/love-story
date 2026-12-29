import { Heart } from 'lucide-react'

// Màn chờ dùng chung cho lúc tải mã trang chủ và lúc tải dữ liệu — cùng một
// giao diện nên hai bước nối nhau không bị nháy.
export default function PageLoading() {
  return (
    <div role="status" className="flex min-h-svh w-full items-center justify-center bg-night px-6 text-blush">
      <div className="flex flex-col items-center gap-5">
        <Heart className="h-8 w-8 animate-pulse text-rose-400" fill="currentColor" aria-hidden="true" />
        <p className="font-display text-xl italic text-mist">Đang mở lại kỷ niệm của hai người…</p>
        <p className="max-w-xs text-center text-xs text-dusk">
          Lần đầu có thể mất vài chục giây vì máy chủ đang thức dậy.
        </p>
      </div>
    </div>
  )
}
