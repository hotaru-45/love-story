import { useEffect, useRef } from 'react'
import { Mic, RotateCcw, Square, Trash2 } from 'lucide-react'
import { usePreferences } from '../../hooks/preferencesContext'
import useVoiceRecorder from '../../hooks/useVoiceRecorder'
import VoicePlayer from './VoicePlayer'
import { formatTime } from './formatTime'

const MAX_MS = 180000

// Ô ghi âm dùng trong form (nền sáng của Modal antd: tone="light").
// value: File vừa ghi (chưa upload) | null. existingUrl: ghi âm đã lưu trước đó.
export default function VoiceRecorder({ value, existingUrl, onChange, onRemoveExisting, tone = 'light' }) {
  const rec = useVoiceRecorder({ maxMs: MAX_MS })
  const { reducedMotion: reduceMotion } = usePreferences()
  const onChangeRef = useRef(onChange)

  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  // Ghi xong → đưa File lên form cha.
  useEffect(() => {
    if (rec.state === 'recorded' && rec.blob) onChangeRef.current?.(rec.blob)
  }, [rec.state, rec.blob])

  const light = tone === 'light'
  const muted = light ? 'text-ink/70' : 'text-mist'

  function discard() {
    rec.reset()
    onChange?.(null)
  }

  // Đã có ghi âm cũ và chưa ghi mới.
  if (existingUrl && !value && rec.state === 'idle') {
    return (
      <div className="flex flex-col gap-2">
        <VoicePlayer src={existingUrl} label="Giọng nói đã lưu" tone={light ? 'light' : 'dark'} />
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={rec.start} className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm ${muted} hover:bg-black/5`}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" /> Ghi lại
          </button>
          <button type="button" onClick={onRemoveExisting} className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm text-rose-700 hover:bg-rose-50">
            <Trash2 className="h-4 w-4" aria-hidden="true" /> Xoá ghi âm
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      {rec.state === 'recorded' && rec.url ? (
        <>
          <VoicePlayer src={rec.url} label="Bản vừa ghi" tone={light ? 'light' : 'dark'} />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={rec.start} className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm ${muted} hover:bg-black/5`}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" /> Ghi lại
            </button>
            <button type="button" onClick={discard} className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm text-rose-700 hover:bg-rose-50">
              <Trash2 className="h-4 w-4" aria-hidden="true" /> Bỏ bản này
            </button>
          </div>
        </>
      ) : (
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={rec.state === 'recording' ? rec.stop : rec.start}
            aria-label={rec.state === 'recording' ? 'Dừng ghi âm' : 'Bắt đầu ghi âm'}
            className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full transition-colors duration-200 ${
              rec.state === 'recording' ? 'bg-rose-600 text-white' : 'border border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100'
            }`}
          >
            {rec.state === 'recording' ? <Square className="h-5 w-5 fill-current" aria-hidden="true" /> : <Mic className="h-6 w-6" aria-hidden="true" />}
          </button>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            {rec.state === 'recording' ? (
              reduceMotion ? (
                <span className="flex items-center gap-2 text-sm text-rose-700">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-600" aria-hidden="true" /> Đang ghi
                </span>
              ) : (
                <span className="flex h-8 items-center gap-[3px]" aria-hidden="true">
                  {rec.levels.map((v, i) => (
                    <span key={i} className="w-[3px] rounded-full bg-rose-500" style={{ height: `${Math.max(12, v * 100)}%` }} />
                  ))}
                </span>
              )
            ) : (
              <span className={`text-sm ${muted}`}>Bấm micro để ghi giọng nói (tối đa 3 phút)</span>
            )}
            <span className={`text-xs tabular-nums ${muted}`} aria-live="polite">
              {rec.state === 'recording' ? `Đang ghi ${formatTime(rec.elapsedMs)} / ${formatTime(MAX_MS)}` : ''}
            </span>
          </div>
        </div>
      )}
      {rec.error && (
        <p role="alert" className="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">
          {rec.error}
        </p>
      )}
    </div>
  )
}
