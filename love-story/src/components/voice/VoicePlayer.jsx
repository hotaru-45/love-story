import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { formatTime } from './formatTime'

// Trình phát gọn cho ghi âm giọng nói. Mỗi lúc chỉ một đoạn phát: đoạn khác bắt
// đầu thì đoạn này tự dừng.
export default function VoicePlayer({ src, label = 'Giọng nói', tone = 'dark', className = '' }) {
  const audioRef = useRef(null)
  const [playing, setPlaying] = useState(false)
  const [current, setCurrent] = useState(0)
  const [duration, setDuration] = useState(0)

  useEffect(() => {
    const onOtherPlay = (e) => {
      if (e.target !== audioRef.current && e.target instanceof HTMLAudioElement) audioRef.current?.pause()
    }
    document.addEventListener('play', onOtherPlay, true)
    return () => document.removeEventListener('play', onOtherPlay, true)
  }, [])

  function toggle() {
    const a = audioRef.current
    if (!a) return
    if (a.paused) a.play().catch(() => {})
    else a.pause()
  }

  // webm từ MediaRecorder thường báo duration = Infinity tới khi phát hết.
  const safeDuration = Number.isFinite(duration) && duration > 0 ? duration : 0
  const dark = tone === 'dark'

  return (
    <div
      className={`flex items-center gap-3 rounded-full border px-2 py-1.5 ${
        dark ? 'border-white/10 bg-white/[0.04] text-blush' : 'border-ink/15 bg-white/60 text-ink'
      } ${className}`}
    >
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false)
          setCurrent(0)
        }}
        onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onDurationChange={(e) => setDuration(e.currentTarget.duration)}
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? `Tạm dừng ${label.toLowerCase()}` : `Nghe ${label.toLowerCase()}`}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-rose-600 text-white transition-transform duration-150 active:scale-95"
      >
        {playing ? <Pause className="h-5 w-5" aria-hidden="true" /> : <Play className="ml-0.5 h-5 w-5" aria-hidden="true" />}
      </button>
      <input
        type="range"
        min={0}
        max={safeDuration || 1}
        step={0.1}
        value={Math.min(current, safeDuration || 1)}
        onChange={(e) => {
          if (audioRef.current) audioRef.current.currentTime = Number(e.target.value)
        }}
        aria-label={`Tua ${label.toLowerCase()}`}
        disabled={!safeDuration}
        className="h-1 min-w-0 flex-1 cursor-pointer accent-rose-500"
      />
      <span className={`shrink-0 pr-2 text-xs tabular-nums ${dark ? 'text-mist' : 'text-ink/70'}`}>
        {formatTime(current * 1000)}
        {safeDuration ? ` / ${formatTime(safeDuration * 1000)}` : ''}
      </span>
    </div>
  )
}
