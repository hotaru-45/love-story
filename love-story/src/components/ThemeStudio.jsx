import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { motion } from 'framer-motion'
import { Check, RotateCcw, X } from 'lucide-react'
import { usePreferences } from '../hooks/preferencesContext'
import { SAVE_NOTES } from '../utils/accountPrefs'
import { AMBIENCES, BACKDROPS, DEFAULT_APPEARANCE, HEADING_FONTS, THEMES, themeColors, themeSwatch } from '../utils/theme'

function Group({ title, hint, children }) {
  return (
    <section className="mt-6 first:mt-0">
      <h4 className="text-sm font-medium text-blush">{title}</h4>
      {hint && <p className="mt-0.5 text-xs leading-relaxed text-dusk">{hint}</p>}
      <div className="mt-3">{children}</div>
    </section>
  )
}

function Chip({ active, onClick, children, ...props }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full border px-4 text-sm transition-colors duration-200 ${
        active ? 'border-rose-400 bg-rose-500/20 text-blush' : 'border-white/12 bg-white/5 text-mist hover:border-white/25 hover:text-blush'
      }`}
      {...props}
    >
      {active && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
      {children}
    </button>
  )
}

function ThemeTile({ theme, hue, active, onPick }) {
  const [night, accent, gold] = themeSwatch(theme, hue)
  const custom = theme.id === 'custom'
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onPick}
      className="group flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl py-1 text-xs text-mist"
    >
      <span
        className={`relative h-14 w-full overflow-hidden rounded-2xl border-2 transition-[border-color,transform] duration-200 group-hover:-translate-y-0.5 ${
          active ? 'border-blush' : 'border-white/12'
        }`}
        style={{
          backgroundOrigin: 'border-box',
          backgroundImage: custom && !active
            ? 'conic-gradient(from 210deg, #fb7185, #fbbf24, #4ade80, #38bdf8, #a78bfa, #fb7185)'
            : `radial-gradient(90% 120% at 15% 0%, ${accent}, transparent 65%), radial-gradient(60% 80% at 100% 100%, ${gold}, transparent 70%)`,
          backgroundColor: night,
        }}
      >
        {active && (
          <span className="absolute inset-0 m-auto flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white">
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        )}
      </span>
      <span className={active ? 'text-blush' : ''}>{theme.label}</span>
    </button>
  )
}

// Đổi màu cả trang tốn khoảng 100ms nên không làm ở từng nấc kéo: đang kéo chỉ đổi
// màu trong bảng này (`panelRef`), ngừng tay một nhịp thì lưu và cả trang đổi theo.
function HueSlider({ hue: saved, panelRef, onCommit }) {
  const [value, setValue] = useState(saved)
  const pending = useRef(null)
  const commit = useRef(onCommit)
  useEffect(() => {
    commit.current = onCommit
  })

  function flush() {
    if (!pending.current) return
    clearTimeout(pending.current.timer)
    const { hue } = pending.current
    pending.current = null
    commit.current(hue)
  }
  // Đóng bảng ngay khi vừa kéo: vẫn lưu màu cuối.
  useEffect(() => () => flush(), [])

  function onChange(event) {
    const hue = Number(event.target.value)
    setValue(hue)
    for (const [name, color] of Object.entries(themeColors({ theme: 'custom', hue }))) panelRef.current?.style.setProperty(`--color-${name}`, color)
    clearTimeout(pending.current?.timer)
    pending.current = { hue, timer: setTimeout(flush, 150) }
  }

  return (
    <label className="mt-4 block text-sm text-mist">
      Kéo để chọn màu
      <input type="range" min="0" max="360" value={value} onChange={onChange} className="hue-slider mt-1" />
    </label>
  )
}

// Bảng "Trang trí": không che trang, để đổi tới đâu thấy ngay tới đó.
export default function ThemeStudio({ onClose }) {
  const { theme, hue, backdrop, ambience, headingFont, reducedMotion, lite, accountSave, setAppearance } = usePreferences()
  const closeRef = useRef(null)
  const panelRef = useRef(null)

  // Trang đã nhận màu mới: bỏ màu xem trước đặt riêng cho bảng.
  useEffect(() => {
    const { style } = panelRef.current
    for (const name of [...style]) if (name.startsWith('--color-')) style.removeProperty(name)
  }, [theme, hue])

  useEffect(() => {
    const opener = document.activeElement
    closeRef.current?.focus()
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      opener?.focus?.()
    }
  }, [onClose])

  // Màu mới loang ra từ chỗ vừa bấm; máy yếu hoặc trình duyệt cũ thì đổi ngay.
  function change(event, next) {
    if (lite || !document.startViewTransition) return setAppearance(next)
    const box = event.currentTarget.getBoundingClientRect()
    const x = box.left + box.width / 2
    const y = box.top + box.height / 2
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
    const transition = document.startViewTransition(() => flushSync(() => setAppearance(next)))
    transition.ready
      .then(() =>
        document.documentElement.animate(
          { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: 550, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' },
        ),
      )
      .catch(() => {})
  }

  return (
    <motion.aside
      ref={panelRef}
      role="dialog"
      aria-labelledby="theme-studio-title"
      initial={{ y: 40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 40, opacity: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-x-0 bottom-0 z-50 flex max-h-[62svh] flex-col rounded-t-[1.75rem] bg-plum-900 shadow-[0_-20px_60px_-10px_rgba(0,0,0,0.7)] ring-1 ring-white/10 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:max-h-[calc(100svh-7rem)] sm:w-[23rem] sm:rounded-[1.75rem]"
    >
      <div className="flex items-center justify-between pb-1 pl-5 pr-2 pt-2">
        <h3 id="theme-studio-title" className="font-display text-2xl text-blush">
          Trang trí
        </h3>
        <div className="flex">
          <button
            type="button"
            onClick={(e) => change(e, DEFAULT_APPEARANCE)}
            className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-3 text-sm text-mist transition-colors hover:text-blush"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Mặc định
          </button>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Đóng bảng trang trí" className="icon-btn text-mist">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="overflow-y-auto overscroll-contain px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-2">
        <Group title="Bộ màu">
          <div className="grid grid-cols-4 gap-2.5">
            {THEMES.map((t) => (
              <ThemeTile key={t.id} theme={t} hue={hue} active={theme === t.id} onPick={(e) => change(e, { theme: t.id })} />
            ))}
          </div>
          {theme === 'custom' && (
            <HueSlider hue={hue} panelRef={panelRef} onCommit={(next) => setAppearance({ hue: next })} />
          )}
        </Group>

        <Group title="Nền trang">
          <div className="flex flex-wrap gap-2">
            {BACKDROPS.map((b) => (
              <Chip key={b.id} active={backdrop === b.id} onClick={(e) => change(e, { backdrop: b.id })}>
                {b.label}
              </Chip>
            ))}
          </div>
        </Group>

        <Group title="Hiệu ứng bay" hint={reducedMotion ? 'Đang bật "Giảm hiệu ứng động" nên phần này không hiện. Tắt mục đó trong Cài đặt để xem.' : undefined}>
          <div className="flex flex-wrap gap-2">
            {AMBIENCES.map((a) => (
              <Chip key={a.id} active={ambience === a.id} onClick={() => setAppearance({ ambience: a.id })}>
                {a.label}
              </Chip>
            ))}
          </div>
        </Group>

        <Group title="Phông tiêu đề">
          <div className="flex flex-wrap gap-2">
            {HEADING_FONTS.map((f) => (
              <Chip key={f.id} active={headingFont === f.id} onClick={(e) => change(e, { headingFont: f.id })}>
                {f.label}
              </Chip>
            ))}
          </div>
        </Group>

        <p role="status" className="mt-6 text-xs leading-relaxed text-dusk">{SAVE_NOTES[accountSave]}</p>
      </div>
    </motion.aside>
  )
}
