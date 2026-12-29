import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/index.css'
import App from './App.jsx'
import { API_BASE_URL } from './utils/api.js'
import { isAuthenticated } from './utils/auth.js'
import { preloadHome } from './utils/preloadHome.js'
import { registerSW } from 'virtual:pwa-register'
// Bắt sự kiện beforeinstallprompt ngay từ đầu (bắn trước khi component mount).
import './hooks/useInstallPrompt.js'

// Service worker: cài lên màn hình chính, cache khung app, nhận thông báo đẩy.
// autoUpdate — bản mới tự kích hoạt ở lần tải sau. Đăng ký sau sự kiện load để
// việc tải sẵn cả web không giành mạng với lần mở đầu tiên.
registerSW()

// Tab cũ còn mở sau khi web lên bản mới: file mã cũ không còn trên server → tải
// lại trang một lần (tối đa mỗi phút một lần, tránh lặp khi mất mạng).
window.addEventListener('vite:preloadError', () => {
  const last = Number(sessionStorage.getItem('chunk-reload') || 0)
  if (!navigator.onLine || Date.now() - last < 60_000) return
  sessionStorage.setItem('chunk-reload', String(Date.now()))
  window.location.reload()
})

// Đánh thức backend (Render free có thể đang ngủ) ngay khi mở trang, song song
// với lúc tải giao diện / gõ mật khẩu, thay vì đợi tới request dữ liệu đầu tiên.
fetch(`${API_BASE_URL}/healthz`, { mode: 'no-cors', cache: 'no-store' }).catch(() => {})

// Đã đăng nhập và đang vào trang chủ: bắt đầu tải ngay, không chờ React dựng xong.
if (isAuthenticated() && /^#?\/?(home.*)?$/.test(window.location.hash)) preloadHome()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
