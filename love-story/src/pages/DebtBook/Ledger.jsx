import { useId, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Feather, Plus } from 'lucide-react'
import DebtReceipt from './DebtReceipt'
import { SIDE_LABEL } from './paper'

const SIDES = ['male', 'female']
const EASE = [0.22, 1, 0.36, 1]

// Sổ nợ hai phía: tablist "Anh nợ em" / "Em nợ anh" (spec §6.2, §6.4).
export default function Ledger({ items, mePartner, canWrite, onAdd, onEdit, onDelete }) {
  const [side, setSide] = useState(mePartner === 'female' ? 'female' : 'male')
  const tabRefs = useRef({})
  const baseId = useId()
  const list = items.filter((i) => i.author_partner === side)
  const canAddHere = canWrite && mePartner === side

  function onKeyDown(e) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    const next = SIDES[(SIDES.indexOf(side) + 1) % SIDES.length]
    setSide(next)
    tabRefs.current[next]?.focus()
  }

  return (
    <section aria-labelledby={`${baseId}-title`} className="relative z-10 px-5 py-24 sm:py-32">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-[11px] font-medium uppercase tracking-[0.4em] text-dust">Phần II</p>
        <h2 id={`${baseId}-title`} className="mt-4 font-display text-3xl italic text-faded sm:text-4xl">
          Những món nợ
        </h2>
      </div>

      <div
        role="tablist"
        aria-label="Phía nợ"
        className="mx-auto mt-10 flex w-fit border border-foil/30"
        onKeyDown={onKeyDown}
      >
        {SIDES.map((s) => {
          const count = items.filter((i) => i.author_partner === s).length
          const active = s === side
          return (
            <button
              key={s}
              ref={(el) => (tabRefs.current[s] = el)}
              type="button"
              role="tab"
              id={`${baseId}-tab-${s}`}
              aria-selected={active}
              aria-controls={`${baseId}-panel`}
              tabIndex={active ? 0 : -1}
              onClick={() => setSide(s)}
              className={`min-h-12 px-5 text-sm tracking-[0.12em] transition-colors duration-300 sm:px-7 ${
                active ? 'bg-foil/15 text-faded' : 'text-dust hover:text-faded'
              }`}
            >
              {SIDE_LABEL[s]} <span className="ml-1 font-display italic">· {count}</span>
            </button>
          )
        })}
      </div>

      <div
        id={`${baseId}-panel`}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${side}`}
        className="mx-auto mt-12 max-w-5xl"
      >
        {list.length === 0 ? (
          <div className="mx-auto max-w-md py-10 text-center">
            <Feather className="mx-auto h-6 w-6 text-foil" strokeWidth={1.25} aria-hidden="true" />
            <p className="mt-4 font-display text-xl italic text-faded">
              {side === 'female' ? 'Em chưa viết món nợ nào.' : 'Anh chưa viết món nợ nào.'}
            </p>
            <p className="mt-2 text-sm text-dust">
              {canAddHere ? 'Có những điều chỉ viết ra mới thật sự nói được.' : 'Trang này vẫn để trống, chờ một ngày được viết.'}
            </p>
          </div>
        ) : (
          <ol className="grid gap-8 md:grid-cols-2">
            <AnimatePresence initial={false}>
              {list.map((item, i) => (
                <motion.li
                  key={item._id}
                  layout
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12, transition: { duration: 0.35 } }}
                  transition={{ duration: 0.7, ease: EASE }}
                >
                  <DebtReceipt item={item} number={i + 1} onEdit={onEdit} onDelete={onDelete} />
                </motion.li>
              ))}
            </AnimatePresence>
          </ol>
        )}

        {canAddHere && (
          <div className="mt-12 flex justify-center">
            <button
              type="button"
              onClick={onAdd}
              className="inline-flex min-h-12 items-center gap-2 border border-foil/50 px-6 text-sm tracking-[0.12em] text-faded transition-colors duration-300 hover:bg-foil/10"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Viết thêm một món nợ
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
