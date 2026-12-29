import { StyleProvider } from '@ant-design/cssinjs'
import { App as AntdApp, ConfigProvider } from 'antd'
import viVN from 'antd/locale/vi_VN'

// Token antd đồng bộ với design system trong styles/index.css (rose-600 đạt
// tương phản 4.5:1 với chữ trắng; font Be Vietnam Pro).
const APP_THEME = {
  token: {
    colorPrimary: '#e11d48',
    colorLink: '#e11d48',
    borderRadius: 14,
    fontFamily: "'Be Vietnam Pro', system-ui, sans-serif",
    controlHeight: 40,
    controlHeightLG: 48,
  },
  components: {
    Button: { primaryShadow: 'none', fontWeight: 500 },
    Modal: { borderRadiusLG: 24 },
  },
}

// Bao quanh các trang có dùng antd. Chỉ import từ trang lazy, để trang đăng
// nhập không phải tải antd.
// `layer`: đưa CSS của antd vào @layer antd (thứ tự khai báo ở styles/index.css)
// để class Tailwind (layer utilities) thắng style mặc định của antd — vd. antd
// tô mọi thẻ <a> màu colorLink, đè mất text-mist của thanh điều hướng.
export default function AntdRoot({ token, children }) {
  const theme = token ? { ...APP_THEME, token: { ...APP_THEME.token, ...token } } : APP_THEME
  return (
    <StyleProvider layer>
      <ConfigProvider theme={theme} locale={viVN}>
        <AntdApp>{children}</AntdApp>
      </ConfigProvider>
    </StyleProvider>
  )
}
