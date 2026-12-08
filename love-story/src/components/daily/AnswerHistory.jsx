import { useCallback, useEffect, useState } from 'react'
import { Drawer } from 'antd'
import dayjs from 'dayjs'
import { fetchAnswerHistory } from '../../utils/loveStoryApi'
import InlineError from '../ui/InlineError'

const PAGE = 20

// Sổ câu trả lời các ngày đã qua. Tải thêm bằng nút (không cuộn vô hạn) để
// dùng được bằng bàn phím.
export default function AnswerHistory({ open, onClose, names }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [done, setDone] = useState(false)

  const loadMore = useCallback(async (before) => {
    setLoading(true)
    setError(null)
    try {
      const page = await fetchAnswerHistory(before, PAGE)
      setItems((list) => [...list, ...page])
      if (page.length < PAGE) setDone(true)
    } catch (err) {
      setError(err.message || 'Không tải được sổ câu trả lời')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const id = setTimeout(() => loadMore(null), 0)
    return () => clearTimeout(id)
  }, [loadMore])

  const last = items[items.length - 1]?.date

  return (
    <Drawer
      open={open}
      onClose={onClose}
      placement="right"
      width="min(480px, 100vw)"
      title="Sổ câu trả lời"
      styles={{ body: { paddingTop: 8 } }}
    >
      {items.length === 0 && !loading && !error && (
        <p className="py-10 text-center text-neutral-500">Chưa có ngày nào được ghi lại. Mai quay lại xem nhé!</p>
      )}
      <ol className="flex flex-col gap-5">
        {items.map((d) => (
          <li key={d.date} className="rounded-2xl border border-black/5 bg-[#fbf6ee] p-4 text-[#3a2a30]">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose-700">
              {dayjs(d.date).format('DD/MM/YYYY')}
            </p>
            <p className="mt-1 font-serif text-[17px] leading-snug">“{d.question}”</p>
            <dl className="mt-3 grid gap-2 text-sm">
              {[
                ['male', d.male_answer],
                ['female', d.female_answer],
              ].map(([p, text]) => (
                <div key={p}>
                  <dt className="font-semibold">{names[p]}</dt>
                  <dd className="whitespace-pre-wrap text-[#5a4650]">{text || <em>Không trả lời</em>}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ol>
      <InlineError message={error} tone="light" onRetry={() => loadMore(last)} className="mt-4" />
      {!done && items.length > 0 && (
        <div className="mt-5 flex justify-center">
          <button
            type="button"
            onClick={() => loadMore(last)}
            disabled={loading}
            className="inline-flex min-h-11 items-center rounded-full border border-black/10 px-5 text-sm hover:bg-black/5 disabled:opacity-50"
          >
            {loading ? 'Đang tải…' : 'Xem thêm'}
          </button>
        </div>
      )}
      {loading && items.length === 0 && <p className="py-10 text-center text-neutral-500" role="status">Đang tải…</p>}
    </Drawer>
  )
}
