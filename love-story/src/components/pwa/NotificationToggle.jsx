import { Bell, Smartphone } from 'lucide-react'
import usePushSubscription from '../../hooks/usePushSubscription'
import useInstallPrompt from '../../hooks/useInstallPrompt'

// Hàng cài đặt "Thông báo trên máy này" + hướng dẫn cài lên màn hình chính.
export default function NotificationToggle() {
  const { supported, permission, subscribed, busy, subscribe, unsubscribe, error } = usePushSubscription()
  const { isIOS, isStandalone, canInstall, promptInstall } = useInstallPrompt()
  const iosNeedsInstall = isIOS && !isStandalone
  const disabled = busy || !supported || iosNeedsInstall || permission === 'denied'

  let description = 'Báo khi người kia điểm danh, viết note, trả lời câu hỏi, có thư mở…'
  if (iosNeedsInstall) description = 'Cài web lên màn hình chính trước để nhận thông báo.'
  else if (!supported) description = 'Trình duyệt này chưa hỗ trợ thông báo đẩy.'
  else if (permission === 'denied')
    description = 'Bạn đã chặn thông báo. Mở cài đặt trang (biểu tượng ổ khoá cạnh địa chỉ web) → Thông báo → Cho phép, rồi tải lại trang.'

  return (
    <div className="flex flex-col">
      <button
        type="button"
        role="switch"
        aria-checked={subscribed}
        aria-disabled={disabled || undefined}
        onClick={() => !disabled && (subscribed ? unsubscribe() : subscribe())}
        className={`flex w-full items-center gap-4 rounded-2xl px-4 py-3.5 text-left transition-colors ${
          disabled ? 'cursor-not-allowed opacity-70' : 'hover:bg-white/5'
        }`}
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/5 text-rose-300">
          <Bell className="h-4.5 w-4.5" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] text-blush">
            Thông báo trên máy này{busy ? ' · đang xử lý…' : ''}
          </span>
          <span className="mt-0.5 block text-xs leading-relaxed text-dusk">{description}</span>
        </span>
        <span
          aria-hidden="true"
          className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200 ${subscribed ? 'bg-rose-500' : 'bg-white/15'}`}
        >
          <span
            className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ease-out ${
              subscribed ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </span>
      </button>
      {error && (
        <p role="alert" className="mx-4 mb-2 rounded-xl bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
          {error}
        </p>
      )}

      {!isStandalone && (iosNeedsInstall || canInstall) && (
        <div className="flex items-start gap-4 rounded-2xl px-4 py-3.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/5 text-rose-300">
            <Smartphone className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[15px] text-blush">Cài lên điện thoại</p>
            {iosNeedsInstall ? (
              <p className="mt-0.5 text-xs leading-relaxed text-dusk">
                Trong Safari: bấm nút Chia sẻ → “Thêm vào MH chính”.
              </p>
            ) : (
              <button type="button" onClick={promptInstall} className="btn-ghost mt-2">
                Cài đặt ngay
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
