import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { isDebtDay, msUntilMidnight } from '../utils/debtDay'

// Chỉ đúng ngày 24/12/2026 mới hiện trên trang chính: một phong bì nhỏ dẫn vào /no.
// Các ngày khác lối vào duy nhất vẫn là dòng chữ mờ cuối lá thư.
export default function DebtDayDoor() {
  const [today, setToday] = useState(() => isDebtDay())

  useEffect(() => {
    const t = setTimeout(() => setToday(isDebtDay()), msUntilMidnight())
    return () => clearTimeout(t)
  }, [today])

  if (!today) return null

  return (
    <section aria-labelledby="debt-door-title" className="relative mx-auto w-full max-w-3xl px-6 pb-16">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden border border-foil/30 bg-soot px-6 py-10 text-center shadow-[0_30px_80px_-40px_rgba(0,0,0,0.9)] sm:px-12"
      >
        <span
          aria-hidden="true"
          className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-seal font-display text-2xl text-vellum/90 shadow-[inset_0_0_0_3px_rgba(0,0,0,0.25),0_6px_18px_-6px_rgba(0,0,0,0.8)]"
        >
          囍
        </span>
        <p className="mt-6 text-[11px] font-medium uppercase tracking-[0.4em] text-dust">24 · 12 · 2026</p>
        <h2 id="debt-door-title" className="mt-3 font-display text-3xl italic text-faded sm:text-4xl">
          Tròn một năm
        </h2>
        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-dust">
          Hôm nay anh có một trang viết riêng cho em. Những thứ anh nợ em, và sẽ không bao giờ trả được.
        </p>
        <Link
          to="/no"
          className="mt-8 inline-flex min-h-11 items-center justify-center border border-foil/50 px-7 text-xs font-semibold uppercase tracking-[0.3em] text-faded transition-colors hover:bg-foil/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foil"
        >
          Mở trang Anh nợ em
        </Link>
      </motion.div>
    </section>
  )
}
