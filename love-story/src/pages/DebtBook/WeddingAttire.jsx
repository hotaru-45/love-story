// Vest chú rể và váy cô dâu, vẽ nét mảnh (line art), treo trên móc, chưa ai mặc.
// SVG thuần, màu currentColor; không dùng ảnh hay emoji.

const STROKE = {
  fill: 'none',
  stroke: 'currentColor',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
}

function Hanger({ spread = 40 }) {
  return (
    <>
      <path d="M60 6c6 0 9 4 8 8-1 4-8 5-8 10" />
      <path d={`M60 24 L${60 - spread} 48 H${60 + spread} Z`} />
    </>
  )
}

export function SuitArt({ className = '', strokeWidth = 1.25 }) {
  return (
    <svg viewBox="0 0 120 200" className={className} aria-hidden="true" {...STROKE} strokeWidth={strokeWidth}>
      <Hanger />
      {/* thân áo */}
      <path d="M24 50 L44 44 L60 72 L76 44 L96 50 L104 152 Q84 164 66 166 L60 150 L54 166 Q36 164 16 152 Z" />
      {/* tay áo */}
      <path d="M24 52 L12 142 L22 145 L28 92" />
      <path d="M96 52 L108 142 L98 145 L92 92" />
      {/* ve áo */}
      <path d="M44 44 L50 70 L44 76 L56 104 L60 72" />
      <path d="M76 44 L70 70 L76 76 L64 104 L60 72" />
      {/* nơ */}
      <path d="M52 58 L60 62 L52 66 Z M68 58 L60 62 L68 66 Z" />
      {/* cúc + khăn túi ngực */}
      <circle cx="60" cy="116" r="1.8" />
      <circle cx="60" cy="130" r="1.8" />
      <path d="M76 96 H92 M78 96 L81 90 L84 96 L87 90 L90 96" />
      <path d="M28 128 H44 M76 128 H92" />
    </svg>
  )
}

export function GownArt({ className = '', strokeWidth = 1.25 }) {
  return (
    <svg viewBox="0 0 120 200" className={className} aria-hidden="true" {...STROKE} strokeWidth={strokeWidth}>
      <Hanger spread={32} />
      {/* dây vai */}
      <path d="M44 48 L47 64 M76 48 L73 64" />
      {/* thân trên cúp ngực */}
      <path d="M47 64 Q53 57 60 65 Q67 57 73 64 L71 92 Q60 97 49 92 Z" />
      {/* nơ eo */}
      <path d="M49 92 Q60 99 71 92 M60 96 l-6 8 M60 96 l6 8" />
      {/* chân váy xoè */}
      <path d="M49 94 Q34 140 10 190 Q60 199 110 190 Q86 140 71 94" />
      {/* nếp váy */}
      <path d="M55 102 Q48 150 36 193" />
      <path d="M65 102 Q72 150 84 193" />
      <path d="M60 100 V196" opacity="0.6" />
      {/* ren viền gấu */}
      {[18, 30, 42, 54, 66, 78, 90, 102].map((x) => (
        <circle key={x} cx={x} cy={x < 60 ? 186 + (60 - x) / 30 : 186 + (x - 60) / 30} r="1.2" />
      ))}
    </svg>
  )
}

// Bản nhỏ 24×24 dùng làm icon món nợ (cùng API với icon lucide).
export function SuitIcon({ className = '', strokeWidth = 1.5 }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...STROKE} strokeWidth={strokeWidth}>
      <path d="M5 5 L9 3.5 L12 9 L15 3.5 L19 5 L20 21 H4 Z" />
      <path d="M9 3.5 L10.5 8 L9.5 9.5 L12 15 L14.5 9.5 L13.5 8 L15 3.5" />
      <path d="M10.5 6.5 L12 7.3 L10.5 8.1 M13.5 6.5 L12 7.3 L13.5 8.1" />
    </svg>
  )
}

export function GownIcon({ className = '', strokeWidth = 1.5 }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...STROKE} strokeWidth={strokeWidth}>
      <path d="M9.5 2.5 L10 6 M14.5 2.5 L14 6" />
      <path d="M10 6 Q11 5 12 6.5 Q13 5 14 6 L13.6 10.5 H10.4 Z" />
      <path d="M10.4 10.5 Q7 15 4 21.5 H20 Q17 15 13.6 10.5" />
      <path d="M12 11 V21.5" opacity="0.6" />
    </svg>
  )
}

// Hai bộ đồ treo hai bên tấm thiệp. Đung đưa rất chậm, tắt khi giảm chuyển động.
export default function HangingAttire({ still }) {
  const sway = still ? '' : 'debt-sway'
  return (
    <div
      role="img"
      aria-label="Một bộ vest chú rể và một chiếc váy cưới treo trên móc, chưa ai mặc"
      className="pointer-events-none"
    >
      {/* mobile: hai bộ đồ đứng cạnh nhau phía trên phong bì */}
      <div className="flex items-end justify-center gap-10 text-foil/45 lg:hidden">
        <SuitArt className={`h-32 w-auto ${sway}`} />
        <GownArt className={`h-32 w-auto ${sway} debt-sway--late`} />
      </div>
      {/* desktop: treo hai bên lề, không đè lên chữ */}
      <figure className="absolute -left-56 top-10 hidden w-40 text-center lg:block xl:-left-64">
        <SuitArt className={`mx-auto h-64 w-auto text-foil/40 ${sway}`} />
        <figcaption className="mt-4 font-display text-sm italic text-dust">Bộ vest chưa từng mặc</figcaption>
      </figure>
      <figure className="absolute -right-56 top-10 hidden w-40 text-center lg:block xl:-right-64">
        <GownArt className={`mx-auto h-64 w-auto text-foil/40 ${sway} debt-sway--late`} />
        <figcaption className="mt-4 font-display text-sm italic text-dust">Chiếc váy chưa từng thử</figcaption>
      </figure>
    </div>
  )
}
