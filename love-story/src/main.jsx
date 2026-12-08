import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { StyleProvider } from '@ant-design/cssinjs'
import './styles/index.css'
import App from './App.jsx'
import { API_BASE_URL } from './utils/api.js'
import { registerSW } from 'virtual:pwa-register'
// Bắt sự kiện beforeinstallprompt ngay từ đầu (bắn trước khi component mount).
import './hooks/useInstallPrompt.js'

// Service worker: cài lên màn hình chính, cache khung app, nhận thông báo đẩy.
// autoUpdate — bản mới tự kích hoạt ở lần tải sau.
registerSW({ immediate: true })

// Đánh thức backend (Render free có thể đang ngủ) ngay khi mở trang, song song
// với lúc tải giao diện / gõ mật khẩu, thay vì đợi tới request dữ liệu đầu tiên.
fetch(`${API_BASE_URL}/healthz`, { mode: 'no-cors', cache: 'no-store' }).catch(() => {})

// `layer`: đưa CSS của antd vào @layer antd (thứ tự khai báo ở styles/index.css)
// để class Tailwind (layer utilities) thắng style mặc định của antd — vd. antd
// tô mọi thẻ <a> màu colorLink, đè mất text-mist của thanh điều hướng.
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <StyleProvider layer>
      <App />
    </StyleProvider>
  </StrictMode>,
)
