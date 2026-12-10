import { useEffect, useId, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { KeyRound, Loader2 } from 'lucide-react'
import { fetchDebtGate, unlockDebt } from '../../utils/loveStoryApi'

// Cổng vào trang: câu hỏi bí mật. Server kiểm tra đáp án; sai thì giữ nguyên
// chữ đã nhập và báo lỗi ngay dưới ô (spec §6.5).
export default function Gate({ onUnlocked }) {
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const inputRef = useRef(null)
  const inputId = useId()
  const errorId = useId()

  useEffect(() => {
    let alive = true
    fetchDebtGate()
      .then((g) => {
        if (!alive) return
        if (g?.unlocked) onUnlocked()
        else setQuestion(g?.question || '')
      })
      .catch((err) => alive && setError(err.message))
    return () => {
      alive = false
    }
  }, [onUnlocked])

  async function submit(e) {
    e.preventDefault()
    if (!answer.trim() || busy) return
    setBusy(true)
    setError('')
    try {
      await unlockDebt(answer)
      onUnlocked()
    } catch (err) {
      setError(err.message)
      inputRef.current?.focus()
    } finally {
      setBusy(false)
    }
  }

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 1.2 }}
      className="relative z-10 mx-auto flex min-h-svh max-w-md flex-col items-center justify-center px-6 text-center"
      aria-labelledby={`${inputId}-title`}
    >
      <p className="text-[11px] font-medium uppercase tracking-[0.4em] text-dust">Một trang không có trên bản đồ</p>
      <h1 id={`${inputId}-title`} className="mt-5 font-display text-4xl italic text-faded sm:text-5xl">
        Anh nợ em
      </h1>
      <div className="debt-rule mt-8 w-full text-foil" aria-hidden="true">
        <KeyRound className="h-4 w-4" />
      </div>

      <form onSubmit={submit} className="mt-8 w-full" noValidate>
        <label htmlFor={inputId} className="block font-display text-xl leading-snug text-faded">
          {question || '…'}
        </label>
        <input
          id={inputId}
          ref={inputRef}
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? errorId : undefined}
          className="mt-5 min-h-12 w-full rounded-none border-0 border-b border-foil/50 bg-transparent px-1 text-center font-display text-2xl text-faded placeholder:text-dust/60 focus:border-foil focus:outline-none"
          placeholder="Chỉ hai đứa mình biết"
        />
        <p id={errorId} role="alert" className="mt-3 min-h-6 text-sm text-[#e0a08f]">
          {error}
        </p>
        <button
          type="submit"
          disabled={busy || !answer.trim()}
          className="mt-4 inline-flex min-h-12 items-center justify-center gap-2 border border-foil/60 px-8 text-sm uppercase tracking-[0.3em] text-faded transition-colors duration-300 hover:bg-foil/10 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          Mở
        </button>
      </form>
    </motion.section>
  )
}
