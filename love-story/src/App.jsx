import { lazy, Suspense, useEffect } from 'react'
import { MotionConfig } from 'framer-motion'
import { HashRouter, Navigate, Routes, Route, useNavigate } from 'react-router-dom'
import PreferencesProvider from './components/PreferencesProvider'
import PageLoading from './components/PageLoading'
import Login from './pages/Login'
import ClosingNotice from './components/closing/ClosingNotice'
import { usePreferences } from './hooks/preferencesContext'
import { clearAuthenticated, isAuthenticated, AUTH_EXPIRED_EVENT } from './utils/auth'
import { unlinkPushOnLogout } from './hooks/usePushSubscription'
import { loadHome } from './utils/preloadHome'

const HomePage = lazy(loadHome)
const DebtBookPage = lazy(() => import('./pages/DebtBook'))
const AnswerBookPage = lazy(() => import('./pages/AnswerBook'))
const WrappedPage = lazy(() => import('./pages/Wrapped'))
const NotFoundPage = lazy(() => import('./pages/NotFound'))

// Build với VITE_ONLY_404=1 thì cả web chỉ hiện trang 404 (tạm ẩn web).
// Build lại bình thường (npm run deploy) là web trở về như cũ.
const ONLY_404 = import.meta.env.VITE_ONLY_404 === '1'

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
    <Suspense fallback={<PageLoading />}>
      <HomePage onRelock={handleRelock} />
    </Suspense>
  )
}

function DebtRoute() {
  if (!isAuthenticated()) {
    return <Navigate to="/" replace />
  }
  return (
    <Suspense fallback={<div className="min-h-svh bg-ash" />}>
      <DebtBookPage />
    </Suspense>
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
