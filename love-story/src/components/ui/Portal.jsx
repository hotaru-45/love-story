import { createPortal } from 'react-dom'

// Render overlay thẳng vào <body> để không bị kẹt trong stacking context của
// <main className="relative z-10"> hay cụm nút nổi (z-40) — nếu không, modal
// z-50 vẫn nằm dưới TopNav và các nút nổi.
export default function Portal({ children }) {
  return createPortal(children, document.body)
}
