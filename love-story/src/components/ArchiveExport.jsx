import { useRef, useState } from 'react'
import { Modal, Progress } from 'antd'
import { Download } from 'lucide-react'
import InlineError from './ui/InlineError'

// Tạo và tải bản lưu trữ HTML tự chứa. Module dựng file chỉ tải khi bấm.
export default function ArchiveExport({ open, onClose }) {
  const [phase, setPhase] = useState('idle') // idle | working | done
  const [progress, setProgress] = useState({ done: 0, total: 1, label: '' })
  const [error, setError] = useState(null)
  const [missing, setMissing] = useState(0)
  const abortRef = useRef(null)

  async function start() {
    setPhase('working')
    setError(null)
    const controller = new AbortController()
    abortRef.current = controller
    try {
      const { buildArchive } = await import('../utils/archive/buildArchive')
      const result = await buildArchive({
        signal: controller.signal,
        onProgress: (done, total, label) => setProgress({ done, total: Math.max(1, total), label }),
      })
      const url = URL.createObjectURL(result.blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `love-story-${result.today}.html`
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 10000)
      setMissing(result.missing)
      setPhase('done')
    } catch (err) {
      setPhase('idle')
      if (err?.name !== 'AbortError') setError(err.message || 'Chưa tạo được bản lưu trữ, thử lại nhé')
    }
  }

  function close() {
    abortRef.current?.abort()
    setPhase('idle')
    setError(null)
    onClose()
  }

  const percent = Math.round((progress.done / progress.total) * 100)

  return (
    <Modal open={open} onCancel={close} footer={null} title="Bản lưu trữ" destroyOnHidden centered>
      <div className="flex flex-col gap-4">
        <p className="text-sm text-neutral-600">
          Gom toàn bộ chương, ảnh, giọng nói, tin nhắn, note, sổ câu trả lời và thư đã mở vào <strong>một file .html</strong>. Mở bằng trình
          duyệt bất kỳ, không cần mạng, không cần server.
        </p>
        {phase === 'working' && (
          <div role="status" aria-live="polite" className="flex flex-col gap-2">
            <Progress percent={percent} strokeColor="var(--color-rose-600)" />
            <p className="text-sm text-neutral-600">{progress.label}</p>
          </div>
        )}
        {phase === 'done' && (
          <p role="status" className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            Xong. File đã được tải về{missing ? ` (bỏ qua ${missing} file không tải được)` : ''}. Mở file bằng trình duyệt bất kỳ, không cần mạng.
          </p>
        )}
        <InlineError message={error} tone="light" />
        <div className="flex justify-end gap-2">
          <button type="button" onClick={close} className="inline-flex min-h-11 items-center rounded-full px-4 text-sm text-neutral-700 hover:bg-black/5">
            {phase === 'working' ? 'Huỷ' : 'Đóng'}
          </button>
          {phase !== 'working' && (
            <button
              type="button"
              onClick={start}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-rose-600 px-5 text-sm font-medium text-white hover:bg-rose-700"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              {phase === 'done' ? 'Tạo lại' : 'Tạo bản lưu trữ'}
            </button>
          )}
        </div>
      </div>
    </Modal>
  )
}
