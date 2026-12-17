import { useCallback, useEffect, useRef, useState } from 'react'

// Điều khiển story: tự chạy durationMs mỗi slide, dừng ở slide cuối.
// `auto = false` (giảm chuyển động) → không tự chạy, thanh của slide hiện tại đầy luôn.
export default function useStoryPlayer(count, { durationMs = 6000, auto = true } = {}) {
  const [index, setIndex] = useState(0)
  const [progress, setProgress] = useState(auto ? 0 : 1)
  const [paused, setPaused] = useState(false)
  const elapsedRef = useRef(0)

  // Cập nhật theo hàm: bấm/chạm liên tiếp trước khi render lại vẫn đi đủ bước.
  const step = useCallback(
    (fn) => {
      elapsedRef.current = 0
      setIndex((i) => Math.max(0, Math.min(count - 1, fn(i))))
      setProgress(auto ? 0 : 1)
    },
    [count, auto],
  )
  const go = useCallback((i) => step(() => i), [step])
  const next = useCallback(() => step((i) => i + 1), [step])
  const prev = useCallback(() => step((i) => i - 1), [step])

  useEffect(() => {
    if (!auto || paused || count === 0) return
    let raf
    let last = performance.now()
    const tick = (now) => {
      elapsedRef.current += now - last
      last = now
      const p = Math.min(1, elapsedRef.current / durationMs)
      setProgress(p)
      if (p >= 1) {
        if (index < count - 1) go(index + 1)
        return
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [auto, paused, index, count, durationMs, go])

  return { index, progress, paused, setPaused, next, prev, go }
}
