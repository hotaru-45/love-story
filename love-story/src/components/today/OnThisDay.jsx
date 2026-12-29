import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import dayjs from 'dayjs'
import { imageAt } from '../../utils/image'
import { BookHeart, ChevronLeft, ChevronRight, MessageCircleQuestion, StickyNote } from 'lucide-react'

const EASE = [0.22, 1, 0.36, 1]

function agoLabel(n) {
  if (n % 12 === 0) return n === 12 ? 'Tròn 1 năm trước' : `Tròn ${n / 12} năm trước`
  if (n === 6) return 'Tròn 6 tháng trước'
  return `${n} tháng trước`
}

function ItemBody({ item, onOpenStory }) {
  const date = dayjs(item.date).format('DD/MM/YYYY')
  if (item.kind === 'chapter') {
    return (
      <button
        type="button"
        onClick={() => onOpenStory?.(item.ref_id)}
        className="group flex w-full items-center gap-4 rounded-2xl text-left"
        aria-label={`Mở chương ${item.title}, ngày ${date}`}
      >
        <span className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-white/5">
          {item.image ? (
            <img src={imageAt(item.image, 240)} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-rose-300">
              <BookHeart className="h-6 w-6" aria-hidden="true" />
            </span>
          )}
        </span>
        <span className="min-w-0">
          <span className="block font-display text-2xl leading-tight text-blush">{item.title}</span>
          <span className="mt-1 line-clamp-2 block text-sm text-mist">{item.excerpt}</span>
          <span className="mt-1 block text-xs text-dusk">{date} · Bấm để mở chương</span>
        </span>
      </button>
    )
  }
  if (item.kind === 'note') {
    return (
      <figure className="rotate-[-0.6deg] rounded-2xl bg-[#fde2e7] p-4 text-ink">
        <figcaption className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-rose-700">
          <StickyNote className="h-3.5 w-3.5" aria-hidden="true" /> {item.title} · {date}
        </figcaption>
        <blockquote className="mt-2 font-serif text-[16px] leading-relaxed">{item.excerpt}</blockquote>
      </figure>
    )
  }
  return (
    <div>
      <p className="flex items-center gap-1.5 text-xs text-dusk">
        <MessageCircleQuestion className="h-3.5 w-3.5 text-gold" aria-hidden="true" /> Câu hỏi ngày {date}
      </p>
      <p className="mt-1 font-display text-xl leading-snug text-blush">“{item.title}”</p>
      <p className="mt-2 text-sm text-mist">{item.excerpt}</p>
    </div>
  )
}

// Phần thưởng nhỏ: không có gì thì không hiện (không cần empty state).
export default function OnThisDay({ items, onOpenStory }) {
  const [idx, setIdx] = useState(0)
  if (!items?.length) return null
  const i = Math.min(idx, items.length - 1)
  const item = items[i]
  const many = items.length > 1

  return (
    <div className="surface flex min-h-[220px] flex-col gap-4 rounded-[2rem] p-6 sm:p-7">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs uppercase tracking-[0.28em] text-gold">
          Ngày này… <span className="ml-1 normal-case tracking-normal text-mist">{agoLabel(item.months_ago)}</span>
        </p>
        {many && (
          <div className="flex items-center gap-1">
            <button type="button" className="icon-btn" aria-label="Kỷ niệm trước" onClick={() => setIdx((i - 1 + items.length) % items.length)}>
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <span className="min-w-10 text-center text-xs tabular-nums text-mist" aria-live="polite">
              {i + 1} / {items.length}
            </span>
            <button type="button" className="icon-btn" aria-label="Kỷ niệm sau" onClick={() => setIdx((i + 1) % items.length)}>
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={`${item.kind}-${item.ref_id}`}
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -12 }}
          transition={{ duration: 0.3, ease: EASE }}
        >
          <ItemBody item={item} onOpenStory={onOpenStory} />
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
