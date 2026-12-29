import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { DailyContext } from '../hooks/dailyContext'
import {
  fetchCheckInStatus,
  fetchSharedNotes,
  checkInToday,
  setCheckInMood,
  fetchDailyQuestion,
  submitDailyAnswer,
  submitGuess,
  scoreGuess,
  createSharedNote,
  updateSharedNote,
  pinSharedNote,
  deleteSharedNote,
  restoreSharedNote,
} from '../utils/loveStoryApi'

const POLL_MS = 30_000

const sortNotes = (list) =>
  [...list].sort((a, b) => Number(b.pinned) - Number(a.pinned) || (a.created_at < b.created_at ? 1 : -1))

// Poll 30s thường trả y như cũ: giữ nguyên tham chiếu để React khỏi vẽ lại cả trang.
const keepSame = (next) => (prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next)

// Dữ liệu điểm danh + note chung. Tự làm mới mỗi 30s khi tab đang mở và ngay
// khi quay lại tab — để thấy người kia vừa điểm danh / vừa viết note.
export default function DailyProvider({ children }) {
  const [status, setStatus] = useState(null)
  const [notes, setNotes] = useState([])
  const [question, setQuestion] = useState(null)
  const [error, setError] = useState(null)
  // genRef tăng mỗi khi có thao tác ghi: kết quả poll bắt đầu TRƯỚC thao tác
  // đó (dữ liệu cũ) sẽ bị bỏ, không ghi đè trạng thái vừa cập nhật.
  const genRef = useRef(0)
  const busyRef = useRef(0)
  const inFlightRef = useRef(false)
  // Đổi cảm xúc liên tục: chỉ áp kết quả của lần gửi mới nhất.
  const moodSeqRef = useRef(0)

  const refresh = useCallback(async () => {
    if (busyRef.current > 0 || inFlightRef.current) return
    inFlightRef.current = true
    const gen = genRef.current
    const stale = () => gen !== genRef.current || busyRef.current > 0
    try {
      const [s, n, q] = await Promise.allSettled([fetchCheckInStatus(), fetchSharedNotes(), fetchDailyQuestion()])
      if (stale()) return
      if (s.status === 'fulfilled') setStatus(keepSame(s.value))
      if (n.status === 'fulfilled') setNotes(keepSame(sortNotes(n.value)))
      if (q.status === 'fulfilled') setQuestion(keepSame(q.value))
      const failed = s.status === 'rejected' ? s.reason : null
      setError(failed ? failed.message || 'Không tải được dữ liệu' : null)
    } finally {
      inFlightRef.current = false
    }
  }, [])

  useEffect(() => {
    // Gọi lần đầu qua timer để không setState đồng bộ trong effect.
    const first = setTimeout(refresh, 0)
    const id = setInterval(() => document.visibilityState === 'visible' && refresh(), POLL_MS)
    const onVisible = () => document.visibilityState === 'visible' && refresh()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearTimeout(first)
      clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [refresh])

  const withBusy = useCallback(async (fn) => {
    genRef.current += 1
    busyRef.current += 1
    try {
      return await fn()
    } finally {
      busyRef.current -= 1
    }
  }, [])

  const value = useMemo(
    () => ({
      status,
      notes,
      question,
      error,
      loading: status === null && !error,
      refresh,

      checkIn: (mood) =>
        withBusy(async () => {
          const partner = status?.me?.partner
          if (partner) setStatus((s) => (s ? { ...s, [`today_${partner}`]: true } : s))
          try {
            setStatus(await checkInToday(mood))
          } catch (err) {
            if (partner) setStatus((s) => (s ? { ...s, [`today_${partner}`]: false } : s))
            throw err
          }
        }),

      // Trả lời câu hỏi hôm nay → server tính luôn là điểm danh, nên làm mới
      // trạng thái điểm danh sau khi gửi xong.
      submitAnswer: async (text) => {
        await withBusy(async () => {
          setQuestion(await submitDailyAnswer(text))
          const partner = status?.me?.partner
          if (partner) setStatus((s) => (s ? { ...s, [`today_${partner}`]: true } : s))
        })
        refresh()
      },

      submitGuess: (text) =>
        withBusy(async () => {
          setQuestion(await submitGuess(text))
        }),

      scoreGuess: (score) =>
        withBusy(async () => {
          setQuestion(await scoreGuess(score))
        }),

      // Đổi cảm xúc hôm nay (lạc quan, lỗi thì hoàn tác). Chưa điểm danh thì
      // server tính luôn là điểm danh.
      setMood: (mood) =>
        withBusy(async () => {
          const partner = status?.me?.partner
          if (!partner) return
          const key = `today_${partner}_mood`
          const prev = status?.[key] ?? ''
          const seq = ++moodSeqRef.current
          setStatus((s) => (s ? { ...s, [key]: mood } : s))
          try {
            const next = await setCheckInMood(mood)
            if (seq === moodSeqRef.current) setStatus(next)
          } catch (err) {
            if (seq === moodSeqRef.current) setStatus((s) => (s ? { ...s, [key]: prev } : s))
            throw err
          }
        }),

      addNote: (input) =>
        withBusy(async () => {
          const created = await createSharedNote(input)
          setNotes((list) => sortNotes([created, ...list]))
        }),

      editNote: (input) =>
        withBusy(async () => {
          const updated = await updateSharedNote(input)
          setNotes((list) => sortNotes(list.map((n) => (n._id === updated._id ? updated : n))))
        }),

      togglePin: (note) =>
        withBusy(async () => {
          const next = !note.pinned
          setNotes((list) => sortNotes(list.map((n) => (n._id === note._id ? { ...n, pinned: next } : n))))
          try {
            const updated = await pinSharedNote(note._id, next)
            setNotes((list) => sortNotes(list.map((n) => (n._id === updated._id ? updated : n))))
          } catch (err) {
            setNotes((list) => sortNotes(list.map((n) => (n._id === note._id ? note : n))))
            throw err
          }
        }),

      // Xoá ngay trên giao diện; trả về hàm hoàn tác.
      removeNote: (note) =>
        withBusy(async () => {
          setNotes((list) => list.filter((n) => n._id !== note._id))
          try {
            await deleteSharedNote(note._id)
          } catch (err) {
            setNotes((list) => sortNotes([note, ...list]))
            throw err
          }
          return () =>
            withBusy(async () => {
              const restored = await restoreSharedNote(note._id)
              setNotes((list) => sortNotes([restored, ...list.filter((n) => n._id !== restored._id)]))
            })
        }),
    }),
    [status, notes, question, error, refresh, withBusy],
  )

  return <DailyContext.Provider value={value}>{children}</DailyContext.Provider>
}
