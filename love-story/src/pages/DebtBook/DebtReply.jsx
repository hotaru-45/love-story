import { Popconfirm } from 'antd'
import { PenLine, Trash2 } from 'lucide-react'

const dateText = (iso) => (iso ? new Date(iso).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric' }) : '')

// Lời em viết lại: một mảnh giấy khác dán dưới tờ giấy nợ, mực khác, chữ ký khác,
// để không lẫn với lời của anh.
export default function DebtReply({ item, canReply, canEdit, onReply, onDeleteReply }) {
  if (!item.reply) {
    if (!canReply) return null
    return (
      <div className="mx-3 mt-3 sm:mx-5">
        <button
          type="button"
          onClick={() => onReply(item)}
          aria-label={`Viết lại cho anh: ${item.title}`}
          className="inline-flex min-h-12 w-full items-center justify-center gap-2 border border-dashed border-[#2c3e57]/45 px-4 text-sm text-[#2c3e57] transition-colors duration-300 hover:bg-[#2c3e57]/5"
        >
          <PenLine className="h-4 w-4" aria-hidden="true" />
          Viết lại cho anh
        </button>
      </div>
    )
  }

  return (
    <section aria-label={`Em viết lại: ${item.title}`} className="debt-reply mx-3 flex flex-col px-5 pb-5 pt-8 sm:mx-5 sm:px-6">
      <span className="debt-reply__tape" aria-hidden="true" />
      <p className="text-[12px] font-semibold uppercase tracking-[0.2em]">Em viết lại</p>
      <p className="mt-2 whitespace-pre-line break-words font-display text-[1.07rem] leading-relaxed">{item.reply}</p>
      <div className="mt-auto flex items-end justify-between gap-3 pt-5">
        <p className="text-[12px]">{dateText(item.reply_at)}</p>
        <p className="text-right font-script text-3xl leading-none">{item.reply_name}</p>
      </div>
      {canEdit && (
        <div className="mt-3 flex justify-end gap-1 border-t border-dashed border-[#2c3e57]/25 pt-2">
          <button
            type="button"
            onClick={() => onReply(item)}
            aria-label={`Sửa lời viết lại: ${item.title}`}
            className="inline-flex min-h-11 items-center gap-1.5 px-3 text-sm underline-offset-4 hover:underline"
          >
            <PenLine className="h-4 w-4" aria-hidden="true" />
            Sửa
          </button>
          <Popconfirm
            title="Xoá lời viết lại này?"
            description="Lời này sẽ không còn hiện trên tờ giấy nợ nữa."
            okText="Xoá"
            cancelText="Giữ lại"
            okButtonProps={{ danger: true }}
            onConfirm={() => onDeleteReply(item)}
          >
            <button
              type="button"
              aria-label={`Xoá lời viết lại: ${item.title}`}
              className="inline-flex min-h-11 items-center gap-1.5 px-3 text-sm transition-colors hover:text-seal"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Xoá
            </button>
          </Popconfirm>
        </div>
      )}
    </section>
  )
}
