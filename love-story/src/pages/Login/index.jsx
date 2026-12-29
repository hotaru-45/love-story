import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, Heart, KeyRound, LoaderCircle, RotateCcw, User } from "lucide-react";
import dayjs from "dayjs";
import "dayjs/locale/vi";
import Art from "../../components/ui/Art";
import { setAuthenticated } from "../../utils/auth";
import { loginRequest } from "../../utils/api";
import { fetchPublicSettings, fileUrl } from "../../utils/loveStoryApi";
import { responsiveImage } from "../../utils/image";
import { loadHome, preloadHome } from "../../utils/preloadHome";

dayjs.locale("vi");

// Tài khoản đăng nhập được xác thực thật qua GraphQL (backend), xem `utils/api.js`.
const MEETING_DATE_FORMAT = "DD/MM/YYYY";

// Câu xoay vòng ở góc ảnh — chỉ là gia vị cảm xúc, không ảnh hưởng logic.
const LOVE_QUOTES = [
  "Yêu không phải tìm một người hoàn hảo, mà là học cách nhìn một người không hoàn hảo một cách hoàn hảo.",
  "Có những ngày bình thường, nhưng ở cạnh nhau lại thấy chẳng ngày nào là bình thường cả.",
  "Nắm tay nhau đi qua vài mùa nắng mưa, rồi nhận ra hoá ra đó chính là hạnh phúc.",
  "Nhà không phải một nơi chốn, nhà là bất cứ đâu có em ở đó.",
  "Thương một người lâu dài không phải vì họ hoàn hảo, mà vì mỗi ngày đều chọn thương tiếp.",
  "Chỉ cần là em, ngày nào cũng là một ngày đáng để mong chờ.",
];

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function useRotatingQuote() {
  const [index, setIndex] = useState(() => Math.floor(Math.random() * LOVE_QUOTES.length));
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    let fadeId;
    const intervalId = setInterval(() => {
      setVisible(false);
      fadeId = setTimeout(() => {
        setIndex((current) => (current + 1) % LOVE_QUOTES.length);
        setVisible(true);
      }, 400);
    }, 7000);
    return () => {
      clearInterval(intervalId);
      clearTimeout(fadeId);
    };
  }, []);

  return { quote: LOVE_QUOTES[index], visible };
}

function Showcase({ coupleInfo, heroBackground }) {
  const { quote, visible } = useRotatingQuote();
  const togetherSince = coupleInfo.startDate ? dayjs(coupleInfo.startDate).format(MEETING_DATE_FORMAT) : "";
  const names = [coupleInfo.person1, coupleInfo.person2].filter(Boolean);

  return (
    <div className="grain relative h-[42svh] w-full shrink-0 overflow-hidden md:h-full md:w-[56%] lg:w-[60%]">
      {heroBackground ? (
        <img
          {...responsiveImage(heroBackground, "(min-width: 768px) 60vw, 100vw")}
          alt=""
          fetchPriority="high"
          className="animate-ken-burns h-full w-full object-cover"
        />
      ) : (
        <div className="h-full w-full bg-[radial-gradient(80%_60%_at_30%_30%,color-mix(in_srgb,var(--color-rose-600)_35%,transparent),transparent),radial-gradient(60%_60%_at_80%_80%,color-mix(in_srgb,var(--color-gold)_20%,transparent),transparent)]" />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-night/40 via-night/20 to-night/90" />
      <div className="absolute inset-0 bg-gradient-to-r from-transparent to-night/60 max-md:hidden" />

      <div className="absolute inset-0 flex flex-col justify-between p-6 sm:p-10 lg:p-14">
        <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.36em] text-blush/90">
          <Heart className="h-3.5 w-3.5 text-rose-400" fill="currentColor" aria-hidden="true" />
          Love Story
        </p>

        <div className="max-w-lg">
          {names.length === 2 && (
            <h2 className="font-display text-5xl font-medium leading-[1] text-blush sm:text-6xl lg:text-7xl">
              <span className="block whitespace-nowrap">{names[0]}</span>
              <span className="block whitespace-nowrap">
                <span className="mr-3 font-script text-[0.7em] font-normal text-gradient-rose">&amp;</span>
                {names[1]}
              </span>
            </h2>
          )}
          {togetherSince && (
            <p className="mt-4 text-xs uppercase tracking-[0.3em] text-mist">
              Bên nhau từ <span className="text-gold">{togetherSince}</span>
            </p>
          )}
          <p
            className={`mt-8 hidden max-w-md font-display text-xl italic leading-snug text-blush/85 transition-opacity duration-500 md:block ${
              visible ? "opacity-100" : "opacity-0"
            }`}
            aria-live="off"
          >
            “{quote}”
          </p>
        </div>
      </div>
    </div>
  );
}

// Ô nhập tự viết (không dùng antd) để trang đăng nhập mở thật nhanh.
function LoginField({ id, label, icon: Icon, error, inputRef, children, ...inputProps }) {
  return (
    <div className="mb-6">
      <label htmlFor={id} className="mb-1.5 block text-[15px] text-mist">
        {label}
      </label>
      <div className="login-field" data-invalid={Boolean(error)}>
        <Icon className="h-4 w-4 shrink-0 text-dusk" aria-hidden="true" />
        <input
          id={id}
          name={id}
          ref={inputRef}
          placeholder={label}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          {...inputProps}
        />
        {children}
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-alert">
          {error}
        </p>
      )}
    </div>
  );
}

function LoginCard({ settingsReady, settingsError, onRetry }) {
  const navigate = useNavigate();
  const usernameRef = useRef(null);
  const passwordRef = useRef(null);
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [leaving, setLeaving] = useState(false);

  // Trong lúc gõ mật khẩu thì tải sẵn mã trang chủ.
  useEffect(() => {
    const id = setTimeout(() => loadHome().catch(() => {}), 1500);
    return () => clearTimeout(id);
  }, []);

  async function handleLogin(event) {
    event.preventDefault();
    if (submitting) return;
    // Đọc thẳng từ ô nhập: có trình duyệt tự điền mà không bắn onChange.
    const username = usernameRef.current.value.trim();
    const password = passwordRef.current.value;
    const missing = {
      username: username ? "" : "Vui lòng nhập tên đăng nhập",
      password: password ? "" : "Vui lòng nhập mật khẩu",
    };
    setErrors(missing);
    if (missing.username || missing.password) {
      (missing.username ? usernameRef : passwordRef).current.focus();
      return;
    }

    setSubmitting(true);
    const { token, tenant, error } = await loginRequest({ username, password });

    if (error) {
      setSubmitting(false);
      setErrors({ form: error });
      return;
    }

    setAuthenticated(token, tenant);
    preloadHome();
    setLeaving(true);
    await wait(450);
    navigate("/home", { replace: true });
  }

  const clearError = (key) => () => (errors[key] || errors.form) && setErrors((e) => ({ ...e, [key]: "", form: "" }));

  return (
    <div className={`w-full max-w-[420px] transition-[opacity,transform] duration-500 ${leaving ? "translate-y-2 opacity-0" : "opacity-100"}`}>
      <div className="animate-fade-in-up">
        <Art name="home" className="mb-4 h-20 w-20 max-md:hidden" />
        <p className="text-xs font-medium uppercase tracking-[0.32em] text-gold">Không gian riêng</p>
        <h1 className="mt-3 font-display text-5xl font-medium leading-none text-blush">Chào mừng về nhà</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-mist">
          Nơi này chỉ dành cho hai người. Đăng nhập để mở lại những kỷ niệm của mình.
        </p>

        <form onSubmit={handleLogin} noValidate className="mt-9">
          <LoginField
            id="username"
            label="Tên đăng nhập"
            icon={User}
            inputRef={usernameRef}
            error={errors.username}
            onChange={clearError("username")}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
          />
          <LoginField
            id="password"
            label="Mật khẩu"
            icon={KeyRound}
            type={showPassword ? "text" : "password"}
            inputRef={passwordRef}
            error={errors.password}
            onChange={clearError("password")}
            autoComplete="current-password"
          >
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              className="-mr-2.5 flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-dusk transition-colors hover:text-blush"
            >
              {showPassword ? <Eye className="h-4 w-4" aria-hidden="true" /> : <EyeOff className="h-4 w-4" aria-hidden="true" />}
            </button>
          </LoginField>

          {errors.form && (
            <p role="alert" className="mb-4 rounded-2xl border border-alert/30 bg-alert/10 px-4 py-3 text-sm text-alert">
              {errors.form}
            </p>
          )}

          <button type="submit" disabled={submitting} className="btn-primary mt-4 w-full py-3.5 text-base">
            {submitting ? (
              <>
                <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                Đang mở cửa…
              </>
            ) : (
              <>
                Vào thế giới của hai đứa
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>
          {!settingsReady && !settingsError && (
            <p role="status" className="mt-3 text-center text-xs text-dusk">
              Đang kết nối máy chủ… lần đầu có thể mất vài chục giây.
            </p>
          )}
          {settingsError && (
            <div role="alert" className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-alert/30 bg-alert/10 px-4 py-3">
              <p className="text-sm text-alert">Chưa kết nối được máy chủ.</p>
              <button type="button" onClick={onRetry} className="btn-ghost shrink-0 !min-h-10 !px-3.5 !text-xs">
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Thử lại
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

const DEFAULT_COUPLE_INFO = { person1: "", person2: "", startDate: "" };

function usePublicSettings() {
  const [settings, setSettings] = useState(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchPublicSettings()
      .then((data) => {
        if (!cancelled) setSettings(data || {});
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setError(false);
    setAttempt((a) => a + 1);
  }, []);

  return {
    ready: settings !== null,
    error,
    retry,
    coupleInfo: {
      person1: settings?.couple_person1 || DEFAULT_COUPLE_INFO.person1,
      person2: settings?.couple_person2 || DEFAULT_COUPLE_INFO.person2,
      startDate: settings?.start_date || DEFAULT_COUPLE_INFO.startDate,
    },
    heroBackground: fileUrl(settings?.FILE_HERO_BACKGROUND),
  };
}

export default function Login() {
  const { ready, error, retry, coupleInfo, heroBackground } = usePublicSettings();

  return (
    <div className="relative flex min-h-svh w-full flex-col bg-night text-blush md:h-svh md:flex-row md:overflow-hidden">
      <Showcase coupleInfo={coupleInfo} heroBackground={heroBackground} />
      <main className="relative flex w-full flex-1 items-center justify-center px-6 py-12 sm:px-10 md:w-[44%] md:overflow-y-auto lg:w-[40%]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_50%_at_80%_10%,color-mix(in_srgb,var(--color-rose-700)_24%,transparent),transparent)]"
        />
        <LoginCard
          settingsReady={ready}
          settingsError={error}
          onRetry={retry}
        />
      </main>
    </div>
  );
}
