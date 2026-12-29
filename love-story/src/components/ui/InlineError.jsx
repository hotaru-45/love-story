import { AlertCircle, RotateCw } from 'lucide-react'

const TONES = {
  dark: { box: 'border-alert/30 bg-alert/10 text-alert', btn: 'text-blush hover:bg-white/10' },
  light: { box: 'border-red-300 bg-red-50 text-red-700', btn: 'text-red-800 hover:bg-red-100' },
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
