import { useRef } from 'react'
import Art from '../ui/Art'
import { DAILY_MOODS } from '../../data/dailyMoodMeta'

// Nhóm radio 6 cảm xúc: Tab vào nhóm (chỉ nút đang chọn nhận focus), mũi tên
// trái/phải đổi lựa chọn, Space/Enter xác nhận. Nút đang chọn có viền gold +
// nhãn đậm — không chỉ đổi màu.
export default function MoodPicker({ value, onChange, disabled = false, label = 'Cảm xúc hôm nay' }) {
  const refs = useRef([])
  const selectedIdx = DAILY_MOODS.findIndex((m) => m.key === value)
  const focusIdx = selectedIdx === -1 ? 0 : selectedIdx

  function move(from, delta) {
    const next = (from + delta + DAILY_MOODS.length) % DAILY_MOODS.length
    refs.current[next]?.focus()
    onChange(DAILY_MOODS[next].key)
  }

  function onKeyDown(e, i) {
    if (disabled) return
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault()
      move(i, 1)
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault()
      move(i, -1)
    }
  }

  return (
    <div role="radiogroup" aria-label={label} aria-disabled={disabled || undefined} className="flex flex-wrap gap-2">
      {DAILY_MOODS.map(({ key, label: text, art }, i) => {
        const checked = value === key
        return (
          <button
            key={key}
            ref={(el) => (refs.current[i] = el)}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={i === focusIdx ? 0 : -1}
            disabled={disabled}
            onClick={() => onChange(key)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={`flex h-16 w-14 flex-col items-center justify-center gap-1 rounded-2xl border transition-[background-color,border-color,transform] duration-200 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 ${
              checked ? 'border-gold/60 bg-white/10 ring-2 ring-gold' : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.07]'
            }`}
          >
            <Art name={art} still className={`h-7 w-7 transition-transform duration-200 ${checked ? 'scale-115' : ''}`} />
            <span className={`text-[11px] leading-none ${checked ? 'font-semibold text-blush' : 'text-mist'}`}>{text}</span>
          </button>
        )
      })}
    </div>
  )
}
