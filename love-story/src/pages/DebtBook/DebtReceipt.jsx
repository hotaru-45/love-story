import { Popconfirm } from 'antd'
import { PenLine, Trash2 } from 'lucide-react'
import { debtIcon } from './debtIcons'
import { DEBT_LABEL } from './paper'
import { DEBT_DAY_TEXT } from '../../utils/debtDay'

// Một tờ giấy nợ: số thứ tự, món nợ, đoạn kể, dấu CHƯA TRẢ, hạn trả kiếp sau (spec §6.4).
export default function DebtReceipt({ item, number, canWrite, onEdit, onDelete }) {
  const { Icon, label } = debtIcon(item.icon)
  const side = DEBT_LABEL
  const no = String(number).padStart(2, '0')

  return (
    <article
      aria-label={`Giấy nợ số ${no}. ${side}: ${item.title}. Chưa trả.`}
      className="debt-paper receipt-perf flex h-full flex-col px-6 pb-6 pt-8 sm:px-7"
    >
      <header className="relative z-[1] flex items-center justify-between gap-3 border-b border-dashed border-umber/25 pb-3">
        <p className="text-[10px] font-semibold uppercase tracking-[0.35em] text-umber/75">Giấy nợ</p>
        <p className="font-display text-sm italic text-umber/75">Số {no}</p>
      </header>

      <div className="relative z-[1] mt-5 flex items-start gap-4">
        <span
          className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-seal/50 text-seal"
          title={label}
        >
          <Icon className="h-[18px] w-[18px]" strokeWidth={1.5} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-umber/75">{side}:</p>
          <h3 className="mt-1 font-display text-[1.65rem] leading-tight text-umber text-balance letterpress">{item.title}</h3>
        </div>
      </div>

      {item.body && (
        <p className="relative z-[1] mt-4 whitespace-pre-line font-display text-[1.07rem] leading-relaxed text-umber/90">
          {item.body}
        </p>
      )}

      <div className="relative z-[1] mt-auto pt-6">
        <div className="flex items-end justify-between gap-3">
          <dl className="space-y-1 text-[12px] text-umber/80">
            <div className="flex gap-1.5 whitespace-nowrap">
              <dt>Ngày lập:</dt>
              <dd>{DEBT_DAY_TEXT}</dd>
            </div>
            <div className="flex gap-1.5 whitespace-nowrap">
              <dt>Hạn trả:</dt>
              <dd className="font-semibold">kiếp sau</dd>
            </div>
          </dl>
          <span className="stamp shrink-0" role="img" aria-label="Chưa trả">
            <span className="text-[15px] font-extrabold uppercase tracking-[0.18em]" aria-hidden="true">
              Chưa trả
            </span>
          </span>
        </div>
        <p className="mt-3 text-right font-script text-3xl leading-none text-umber/85">{item.author_name}</p>

        {canWrite && item.is_mine && (
          <div className="mt-4 flex justify-end gap-1 border-t border-dashed border-umber/20 pt-3">
            <button
              type="button"
              onClick={() => onEdit(item)}
              className="inline-flex min-h-11 items-center gap-1.5 px-3 text-sm text-umber/80 transition-colors hover:text-umber"
            >
              <PenLine className="h-4 w-4" aria-hidden="true" />
              Sửa
            </button>
            <Popconfirm
              title="Xé tờ giấy nợ này?"
              description="Món nợ vẫn còn đó, chỉ là không ghi ra nữa."
              okText="Xé"
              cancelText="Giữ lại"
              okButtonProps={{ danger: true }}
              onConfirm={() => onDelete(item)}
            >
              <button
                type="button"
                className="inline-flex min-h-11 items-center gap-1.5 px-3 text-sm text-umber/80 transition-colors hover:text-seal"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Xoá
              </button>
            </Popconfirm>
          </div>
        )}
      </div>
    </article>
  )
}
