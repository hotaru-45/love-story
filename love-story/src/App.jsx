import { lazy, Suspense, useEffect } from 'react'
import { MotionConfig } from 'framer-motion'
import { HashRouter, Navigate, Routes, Route, useNavigate } from 'react-router-dom'
import { App as AntdApp, ConfigProvider } from 'antd'
import PreferencesProvider from './components/PreferencesProvider'
import UnlockProvider from './components/UnlockProvider'
import LoveStoryDataProvider from './components/LoveStoryDataProvider'
import DailyProvider from './components/DailyProvider'
import Login from './pages/Login'
import Experience from './pages/Experience'
import ClosingNotice from './components/closing/ClosingNotice'
import { usePreferences } from './hooks/preferencesContext'
import viVN from 'antd/locale/vi_VN'
import { clearAuthenticated, isAuthenticated, AUTH_EXPIRED_EVENT } from './utils/auth'
import { unlinkPushOnLogout } from './hooks/usePushSubscription'

const DebtBookPage = lazy(() => import('./pages/DebtBook'))
const AnswerBookPage = lazy(() => import('./pages/AnswerBook'))
const WrappedPage = lazy(() => import('./pages/Wrapped'))
const NotFoundPage = lazy(() => import('./pages/NotFound'))

// Build với VITE_ONLY_404=1 thì cả web chỉ hiện trang 404 (tạm ẩn web).
// Build lại bình thường (npm run deploy) là web trở về như cũ.
const ONLY_404 = import.meta.env.VITE_ONLY_404 === '1'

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

// Lắng nghe sự kiện phát ra khi API phát hiện token hết hạn (xem
// `utils/auth.js#notifyAuthExpired`) và điều hướng về trang Login thay vì để
// người dùng đứng đơ trên màn hình báo lỗi "not authenticated".
function AuthExpiryWatcher() {
  const navigate = useNavigate()

  useEffect(() => {
    function handleAuthExpired() {
      navigate('/', { replace: true })
    }
    window.addEventListener(AUTH_EXPIRED_EVENT, handleAuthExpired)
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handleAuthExpired)
  }, [navigate])

  return null
}

function LoginRoute() {
  return isAuthenticated() ? <Navigate to="/home" replace /> : <Login />
}

function HomeRoute() {
  const navigate = useNavigate()

  if (!isAuthenticated()) {
    return <Navigate to="/" replace />
  }

  async function handleRelock() {
    await unlinkPushOnLogout()
    clearAuthenticated()
    navigate('/', { replace: true })
  }

  return (
    <ConfigProvider theme={APP_THEME} locale={viVN}>
      <AntdApp>
        <LoveStoryDataProvider>
          <DailyProvider>
            <UnlockProvider>
              <Experience onRelock={handleRelock} />
            </UnlockProvider>
          </DailyProvider>
        </LoveStoryDataProvider>
      </AntdApp>
    </ConfigProvider>
  )
}

// Theme antd riêng cho trang ẩn "Anh nợ em": son đỏ cũ, không hồng.
const DEBT_THEME = {
  ...APP_THEME,
  token: { ...APP_THEME.token, colorPrimary: '#7d2b22', colorLink: '#7d2b22', colorBgElevated: '#f7f0e3', borderRadius: 6 },
}

function DebtRoute() {
  if (!isAuthenticated()) {
    return <Navigate to="/" replace />
  }
  return (
    <ConfigProvider theme={DEBT_THEME} locale={viVN}>
      <AntdApp>
        <Suspense fallback={<div className="min-h-svh bg-ash" />}>
          <DebtBookPage />
        </Suspense>
      </AntdApp>
    </ConfigProvider>
  )
}

function AnswerBookRoute() {
  if (!isAuthenticated()) {
    return <Navigate to="/" replace />
  }
  return (
    <Suspense fallback={<div className="min-h-svh bg-night" />}>
      <AnswerBookPage />
    </Suspense>
  )
}

function WrappedRoute() {
  if (!isAuthenticated()) {
    return <Navigate to="/" replace />
  }
  return (
    <Suspense fallback={<div className="min-h-svh bg-night" />}>
      <WrappedPage />
    </Suspense>
  )
}

function App() {
  const { reducedMotion } = usePreferences()

  return (
    <MotionConfig reducedMotion={reducedMotion ? 'always' : 'never'}>
      <HashRouter>
        <AuthExpiryWatcher />
        <ClosingNotice />
        <Routes>
          {!ONLY_404 && <Route path="/" element={<LoginRoute />} />}
          {!ONLY_404 && <Route path="/home" element={<HomeRoute />} />}
          {!ONLY_404 && <Route path="/no" element={<DebtRoute />} />}
          {!ONLY_404 && <Route path="/hoi-dap" element={<AnswerBookRoute />} />}
          {!ONLY_404 && <Route path="/nam-cua-minh" element={<WrappedRoute />} />}
          <Route
            path="*"
            element={
              <Suspense fallback={<div className="min-h-svh bg-night" />}>
                <NotFoundPage />
              </Suspense>
            }
          />
        </Routes>
      </HashRouter>
    </MotionConfig>
  )
}

function Root() {
  return (
    <PreferencesProvider>
      <App />
    </PreferencesProvider>
  )
}

export default Root
