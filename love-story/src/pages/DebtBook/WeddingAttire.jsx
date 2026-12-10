// Icon vest chú rể và váy cô dâu (24×24, nét mảnh, currentColor) cho món nợ.
// Ảnh thật của hai bộ đồ nằm ở Wardrobe.jsx.

const STROKE = {
  fill: 'none',
  stroke: 'currentColor',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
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
