// Tờ cuối sổ: có số, có chỗ ký, không có món nợ. Không tính vào tổng.
export default function BlankReceipt({ number }) {
  const no = String(number).padStart(2, '0')

  return (
    <article aria-label={`Giấy nợ số ${no}, để trống`} className="debt-blank flex h-full flex-col px-6 pb-6 pt-8 sm:px-7">
      <header className="flex items-center justify-between gap-3 border-b border-dashed border-umber/25 pb-3 text-umber/80">
        <p className="text-[11px] font-semibold uppercase tracking-[0.35em]">Giấy nợ</p>
        <p className="font-display text-sm italic">Số {no}</p>
      </header>
      <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.25em] text-umber/80">Anh nợ em:</p>
      <div aria-hidden="true" className="debt-blank__lines mt-2 min-h-40 flex-1" />
      <p className="mt-6 text-balance text-center font-display text-lg italic leading-relaxed text-umber/90">
        Món này anh để trống. Có những điều viết bao nhiêu cũng thấy thiếu.
      </p>
    </article>
  )
}
