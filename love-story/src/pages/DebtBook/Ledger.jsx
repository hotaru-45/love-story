import { useId } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Feather, Plus } from 'lucide-react'
import BlankReceipt from './BlankReceipt'
import DebtReceipt from './DebtReceipt'
import DebtReply from './DebtReply'

const EASE = [0.22, 1, 0.36, 1]

// Sổ nợ một phía: chỉ "Anh nợ em", chỉ tài khoản nam được viết (spec §2, §6.4).
export default function Ledger({ items, canWrite, canReply, onAdd, onEdit, onDelete, onReply, onDeleteReply }) {
  const baseId = useId()
  const replies = items.filter((i) => i.reply).length

  return (
    <section aria-labelledby={`${baseId}-title`} className="relative z-10 px-5 py-24 sm:py-32">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-[11px] font-medium uppercase tracking-[0.4em] text-dust">Phần IV</p>
        <h2 id={`${baseId}-title`} className="mt-4 text-balance font-display text-3xl italic text-faded sm:text-4xl">
          Những món nợ
        </h2>
        <p className="mt-3 text-sm text-dust">
          {items.length ? `${items.length} tờ giấy nợ, tất cả đều chưa trả` : 'Chưa có tờ giấy nợ nào'}
        </p>
        {replies > 0 && <p className="mt-1 text-sm text-[#2c3e57]">Em đã viết lại dưới {replies} tờ</p>}
        {items.length > 0 && <p className="mt-4 text-sm italic text-dust">Chạm vào con dấu để thử trả một món.</p>}
      </div>

      <div className="mx-auto mt-14 max-w-5xl">
        {items.length === 0 ? (
          <div className="mx-auto max-w-md py-10 text-center">
            <Feather className="mx-auto h-6 w-6 text-foil" strokeWidth={1.25} aria-hidden="true" />
            <p className="mt-4 font-display text-xl italic text-faded">Anh chưa viết món nợ nào.</p>
            <p className="mt-2 text-sm text-dust">
              {canWrite ? 'Có những điều chỉ viết ra mới thật sự nói được.' : 'Trang này vẫn để trống, chờ anh viết.'}
            </p>
          </div>
        ) : (
          <ol className="grid gap-8 md:grid-cols-2">
            <AnimatePresence initial={false}>
              {items.map((item, i) => (
                <motion.li
                  key={item._id}
                  className="debt-pair"
                  layout
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12, transition: { duration: 0.35 } }}
                  transition={{ duration: 0.7, ease: EASE }}
                >
                  <DebtReceipt item={item} number={i + 1} canWrite={canWrite} onEdit={onEdit} onDelete={onDelete} />
                  <DebtReply
                    item={item}
                    canReply={canReply}
                    canEdit={canReply || canWrite}
                    onReply={onReply}
                    onDeleteReply={onDeleteReply}
                  />
                </motion.li>
              ))}
            </AnimatePresence>
            <li className="debt-pair">
              <BlankReceipt number={items.length + 1} />
            </li>
          </ol>
        )}

        {canWrite && (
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
