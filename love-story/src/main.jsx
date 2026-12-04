import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { StyleProvider } from '@ant-design/cssinjs'
import './styles/index.css'
import App from './App.jsx'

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
