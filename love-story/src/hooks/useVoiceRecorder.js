import { useCallback, useEffect, useRef, useState } from 'react'

const BARS = 24
const EMPTY_LEVELS = new Array(BARS).fill(0)

const MIC_ERROR = 'Trình duyệt chưa cho dùng micro. Bấm biểu tượng ổ khoá cạnh địa chỉ web để cho phép, rồi thử lại.'

function pickMimeType() {
  if (typeof MediaRecorder === 'undefined') return null
  for (const t of ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4']) {
    if (MediaRecorder.isTypeSupported?.(t)) return t
  }
  return ''
}

// Ghi âm giọng nói bằng MediaRecorder. `levels` (24 giá trị 0..1, mới nhất ở cuối)
// lấy từ AnalyserNode để vẽ vạch mức âm. Tự dừng ở maxMs. Mọi stream/AudioContext được dọn khi dừng/unmount.
export default function useVoiceRecorder({ maxMs = 180000 } = {}) {
  const [state, setState] = useState('idle') // idle | recording | recorded | error
  const [elapsedMs, setElapsedMs] = useState(0)
  const [levels, setLevels] = useState(EMPTY_LEVELS)
  const [blob, setBlob] = useState(null)
  const [url, setUrl] = useState(null)
  const [error, setError] = useState(null)
  const refs = useRef({})

  const cleanupStream = useCallback(() => {
    const r = refs.current
    cancelAnimationFrame(r.raf)
    clearInterval(r.timer)
    r.stream?.getTracks().forEach((t) => t.stop())
    r.ctx?.close().catch(() => {})
    refs.current = { ...r, raf: 0, timer: 0, stream: null, ctx: null }
    setLevels(EMPTY_LEVELS)
  }, [])

  const stop = useCallback(() => {
    const rec = refs.current.recorder
    if (rec && rec.state !== 'inactive') rec.stop()
  }, [])

  const reset = useCallback(() => {
    stop()
    cleanupStream()
    setUrl((old) => {
      if (old) URL.revokeObjectURL(old)
      return null
    })
    setBlob(null)
    setElapsedMs(0)
    setError(null)
    setState('idle')
  }, [stop, cleanupStream])

  const start = useCallback(async () => {
    const mimeType = pickMimeType()
    if (mimeType === null || !navigator.mediaDevices?.getUserMedia) {
      setError('Trình duyệt này chưa hỗ trợ ghi âm. Thử Chrome, Edge hoặc Safari mới nhé.')
      setState('error')
      return
    }
    reset()
    let stream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch {
      setError(MIC_ERROR)
      setState('error')
      return
    }
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined)
    const chunks = []
    recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data)
    recorder.onstop = () => {
      const type = recorder.mimeType || mimeType || 'audio/webm'
      const ext = type.includes('mp4') ? 'm4a' : 'webm'
      const file = new File(chunks, `voice.${ext}`, { type })
      cleanupStream()
      setBlob(file)
      setUrl(URL.createObjectURL(file))
      setState('recorded')
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext
    let ctx = null
    let analyser = null
    if (AudioCtx) {
      ctx = new AudioCtx()
      analyser = ctx.createAnalyser()
      analyser.fftSize = 256
      ctx.createMediaStreamSource(stream).connect(analyser)
    }
    const startedAt = Date.now()
    const buf = analyser ? new Uint8Array(analyser.frequencyBinCount) : null
    let frame = 0
    const tick = () => {
      // ~12 lần/giây là đủ mượt cho vạch mức âm, đỡ render thừa.
      if (analyser && frame++ % 5 === 0) {
        analyser.getByteTimeDomainData(buf)
        let peak = 0
        for (const v of buf) peak = Math.max(peak, Math.abs(v - 128))
        const level = Math.min(1, peak / 64)
        setLevels((prev) => [...prev.slice(1), level])
      }
      refs.current.raf = requestAnimationFrame(tick)
    }
    const timer = setInterval(() => {
      const ms = Date.now() - startedAt
      setElapsedMs(ms)
      if (ms >= maxMs) recorder.state !== 'inactive' && recorder.stop()
    }, 200)

    refs.current = { recorder, stream, ctx, timer, raf: requestAnimationFrame(tick) }
    recorder.start(1000)
    setState('recording')
  }, [maxMs, reset, cleanupStream])

  useEffect(
    () => () => {
      const r = refs.current
      if (r.recorder && r.recorder.state !== 'inactive') {
        r.recorder.onstop = null
        r.recorder.stop()
      }
      cancelAnimationFrame(r.raf)
      clearInterval(r.timer)
      r.stream?.getTracks().forEach((t) => t.stop())
      r.ctx?.close().catch(() => {})
    },
    [],
  )

  // Thu hồi object URL cũ khi đổi bản ghi / unmount.
  useEffect(() => () => url && URL.revokeObjectURL(url), [url])

  return { state, elapsedMs, levels, blob, url, error, start, stop, reset }
}
