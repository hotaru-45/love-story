import { useEffect, useState } from 'react'

const PAID_MS = 1800

// Con dấu CHƯA TRẢ. Bấm vào thì dấu "Đã trả" hiện lên một thoáng rồi phai, không lưu gì:
// trang này không có trạng thái "đã trả" (spec §1).
// `children` là phần ngày lập, hạn trả đứng cùng hàng bên trái con dấu.
export default function DebtStamp({ title, children }) {
  const [phase, setPhase] = useState('unpaid') // unpaid | paid | failed

  useEffect(() => {
    if (phase !== 'paid') return undefined
    const t = setTimeout(() => setPhase('failed'), PAID_MS)
    return () => clearTimeout(t)
  }, [phase])

  return (
    <>
      <div className="flex items-end justify-between gap-3">
        {children}
        <button
          type="button"
          onClick={() => setPhase('paid')}
          aria-label={`Chưa trả. Thử trả món nợ: ${title}`}
          className="debt-stamp shrink-0"
          data-paid={phase === 'paid'}
        >
          <span className="stamp debt-stamp__unpaid" aria-hidden="true">
            <span className="text-[15px] font-extrabold uppercase tracking-[0.18em]">Chưa trả</span>
          </span>
          <span className="stamp debt-stamp__paid" aria-hidden="true">
            <span className="text-[15px] font-extrabold uppercase tracking-[0.18em]">Đã trả</span>
          </span>
        </button>
      </div>
      <p role="status" className="mt-3 min-h-5 text-right text-[13px] italic text-umber/85">
        {phase === 'failed' && 'Kiếp này không kịp nữa.'}
      </p>
    </>
  )
}
