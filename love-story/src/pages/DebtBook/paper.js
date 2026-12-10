// Mép giấy răng cưa (deckled edge): polygon có độ lệch nhỏ, tất định theo seed
// để mỗi lần render ra cùng một hình (không nhảy khi re-render).
function rand(seed) {
  let s = seed >>> 0 || 1
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

export function deckleClip(seed = 1, steps = 28, depth = 0.9) {
  const r = rand(seed)
  const j = () => (r() * depth).toFixed(2)
  const pts = []
  for (let i = 0; i <= steps; i++) pts.push(`${((i / steps) * 100).toFixed(2)}% ${j()}%`)
  for (let i = 1; i <= steps; i++) pts.push(`${(100 - j()).toFixed(2)}% ${((i / steps) * 100).toFixed(2)}%`)
  for (let i = steps - 1; i >= 0; i--) pts.push(`${((i / steps) * 100).toFixed(2)}% ${(100 - j()).toFixed(2)}%`)
  for (let i = steps - 1; i >= 1; i--) pts.push(`${j()}% ${((i / steps) * 100).toFixed(2)}%`)
  return `polygon(${pts.join(',')})`
}

export const SIDE_LABEL = { male: 'Anh nợ em', female: 'Em nợ anh' }

export function formatDay(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const p = (n) => String(n).padStart(2, '0')
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`
}
