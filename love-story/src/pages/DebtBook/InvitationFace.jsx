// Mặt chữ của tấm thiệp, dùng chung cho thiệp trên màn hình và bản 12×17 cm
// (tải ảnh / in), để hai bản không bao giờ lệch nội dung.
// size="screen": co giãn theo màn hình. size="print": cỡ cố định cho khung 600×850.

const SIZES = {
  screen: {
    xi: 'text-6xl sm:text-7xl',
    families: 'mt-8 text-[13px]',
    announce: 'mt-9 text-[11px]',
    names: 'mt-6',
    name: 'text-5xl sm:text-6xl',
    amp: 'text-2xl',
    rule: 'mt-9',
    details: 'mt-8 space-y-6',
    date: 'text-2xl',
    lunar: 'text-base',
    place: 'text-xl',
    verse: 'mt-10 text-lg',
    closing: 'mt-8 text-[13px]',
    stamp: 'mt-12 text-[11px]',
  },
  print: {
    xi: 'text-5xl',
    families: 'mt-5 text-[12px]',
    announce: 'mt-6 text-[10px]',
    names: 'mt-4',
    name: 'text-[44px]',
    amp: 'text-xl',
    rule: 'mt-6',
    details: 'mt-5 space-y-4',
    date: 'text-xl',
    lunar: 'text-[14px]',
    place: 'text-[17px]',
    verse: 'mt-6 text-[15px]',
    closing: 'mt-5 text-[12px]',
    stamp: 'mt-7 text-[10px]',
  },
}

// show: children thường là phần tử JSX (luôn truthy), nên chỗ gọi phải tự nói có gì để hiện không.
function Row({ label, show = true, children }) {
  if (!show || !children) return null
  return (
    <div>
      {label && <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.35em] text-umber/75">{label}</p>}
      <div className="mt-1.5">{children}</div>
    </div>
  )
}

export default function InvitationFace({ invitation: inv, groom, bride, size = 'screen' }) {
  const s = SIZES[size]
  return (
    <>
      <p className={`font-display leading-none text-seal letterpress ${s.xi}`} aria-hidden="true">
        囍
      </p>

      {(inv.groom_family || inv.bride_family) && (
        <div className={`grid grid-cols-2 gap-5 leading-relaxed text-umber/85 letterpress ${s.families}`}>
          <Row label="Nhà trai">{inv.groom_family}</Row>
          <Row label="Nhà gái">{inv.bride_family}</Row>
        </div>
      )}

      <p className={`font-semibold uppercase tracking-[0.32em] text-umber/80 ${s.announce}`}>
        Trân trọng báo tin lễ thành hôn của
      </p>

      <div className={`flex flex-col items-center gap-1 ${s.names}`}>
        <p className="text-[10px] uppercase tracking-[0.35em] text-umber/70">Chú rể</p>
        <p className={`font-script leading-tight text-umber letterpress ${s.name}`}>{groom}</p>
        <p className={`my-1 font-display italic text-foil ${s.amp}`} aria-hidden="true">
          &amp;
        </p>
        <p className={`font-script leading-tight text-umber letterpress ${s.name}`}>{bride}</p>
        <p className="text-[10px] uppercase tracking-[0.35em] text-umber/70">Cô dâu</p>
      </div>

      <div className={`mx-auto h-px w-24 bg-foil/60 ${s.rule}`} aria-hidden="true" />

      <div className={`font-display text-umber letterpress ${s.details}`}>
        <Row label="Hôn lễ được cử hành vào" show={Boolean(inv.date_text || inv.lunar_text)}>
          {inv.date_text && <p className={`text-balance leading-snug ${s.date}`}>{inv.date_text}</p>}
          {inv.lunar_text && <p className={`mt-1 text-balance italic text-umber/75 ${s.lunar}`}>{inv.lunar_text}</p>}
        </Row>
        <Row label="Tại" show={Boolean(inv.place_text)}>
          <p className={`text-balance leading-snug ${s.place}`}>{inv.place_text}</p>
        </Row>
      </div>

      {inv.verse && (
        <p className={`mx-auto max-w-sm font-display italic leading-relaxed text-umber/85 ${s.verse}`}>“{inv.verse}”</p>
      )}
      {inv.closing && <p className={`mx-auto max-w-sm leading-relaxed text-umber/80 ${s.closing}`}>{inv.closing}</p>}

      <div className={`flex justify-center ${s.stamp}`}>
        <p className="never-sent px-4 py-2 font-bold uppercase tracking-[0.28em]">Thiệp này chưa từng được gửi đi</p>
      </div>
    </>
  )
}
