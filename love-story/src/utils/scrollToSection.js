// App dùng HashRouter: link `href="#gallery"` sẽ đổi hash thành route "/gallery"
// (không tồn tại) và router đẩy về trang chủ. Vì vậy chặn hành vi mặc định
// rồi tự cuộn tới section, không đụng vào URL.
export function scrollToSection(event, id) {
  event?.preventDefault()
  const el = document.getElementById(id)
  if (!el) return
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
}
