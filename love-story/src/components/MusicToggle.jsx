import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { usePreferences } from '../hooks/preferencesContext'
import { useLoveStoryData } from '../hooks/loveStoryDataContext'

export default function MusicToggle() {
  const { musicSrc, trackTitle } = useLoveStoryData()
  const audioRef = useRef(null)
  const [playing, setPlaying] = useState(false)
  const { music } = usePreferences()

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    if (playing && music) {
      audio.play().catch(() => setPlaying(false))
    } else {
      audio.pause()
    }
  }, [playing, music])

  if (!music || !musicSrc) return null

  return (
    <>
      <audio ref={audioRef} src={musicSrc} loop preload="none" />
      <button
        type="button"
        onClick={() => setPlaying((p) => !p)}
        aria-label={playing ? 'Tạm dừng nhạc nền' : 'Phát nhạc nền'}
        aria-pressed={playing}
        className="glass flex min-h-12 items-center gap-2.5 rounded-full py-1.5 pl-1.5 pr-1.5 shadow-xl transition-transform active:scale-95 sm:pr-4"
      >
        <span
          className={`flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-rose-500 to-rose-700 text-white ${
            playing ? 'animate-soft-glow' : ''
          }`}
        >
          {playing ? (
            <Pause className="h-4 w-4" fill="currentColor" aria-hidden="true" />
          ) : (
            <Play className="ml-0.5 h-4 w-4" fill="currentColor" aria-hidden="true" />
          )}
        </span>
        <span className="hidden max-w-[10rem] truncate text-sm text-blush sm:block">
          {playing ? trackTitle || 'Đang phát' : 'Nhạc nền'}
        </span>
        {playing && (
          <span className="hidden h-3.5 items-end gap-0.5 sm:flex" aria-hidden="true">
            {[0, 1, 2].map((bar) => (
              <span
                key={bar}
                className="waveform-bar h-full w-0.5 rounded-full bg-rose-300"
                style={{ animationDelay: `${bar * 0.15}s` }}
              />
            ))}
          </span>
        )}
      </button>
    </>
  )
}
