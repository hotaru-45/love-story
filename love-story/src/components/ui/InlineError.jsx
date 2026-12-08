import { AlertCircle, RotateCw } from 'lucide-react'

const TONES = {
  dark: { box: 'border-rose-400/30 bg-rose-500/10 text-rose-200', btn: 'text-blush hover:bg-white/10' },
  light: { box: 'border-rose-300 bg-rose-50 text-rose-700', btn: 'text-rose-800 hover:bg-rose-100' },
}

// Lỗi đứng yên ngay trong khung (không dùng toast tự tắt), kèm nút thử lại.
// tone="light" dùng trong Modal nền sáng của antd.
export default function InlineError({ message, onRetry, tone = 'dark', className = '' }) {
  if (!message) return null
  const t = TONES[tone] || TONES.dark
  return (
    <div role="alert" className={`flex flex-wrap items-center gap-3 rounded-2xl border px-4 py-3 text-sm ${t.box} ${className}`}>
      <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="min-w-0 flex-1">{message}</span>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 font-medium ${t.btn}`}
        >
          <RotateCw className="h-4 w-4" aria-hidden="true" />
          Thử lại
        </button>
      )}
    </div>
  )
}
