import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { App as AntdApp, ConfigProvider, DatePicker, Form, Input, theme as antdTheme } from "antd";
import viVN from "antd/locale/vi_VN";
import { ArrowRight, CalendarHeart, Heart, KeyRound, LoaderCircle, RotateCcw, User } from "lucide-react";
import dayjs from "dayjs";
import "dayjs/locale/vi";
import { setAuthenticated } from "../../utils/auth";
import { loginRequest } from "../../utils/api";
import { fetchPublicSettings, fileUrl } from "../../utils/loveStoryApi";

dayjs.locale("vi");

// Tài khoản đăng nhập được xác thực thật qua GraphQL (backend), xem `utils/api.js`.
// Ngày quan trọng là lớp kiểm tra riêng ở FE, giá trị lấy từ
// `LoveStory_public_settings` (BE) thay vì hardcode trong bundle.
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

function isMeetingDateValid(meetingDate, anniversaryPassword) {
  return Boolean(meetingDate) && Boolean(anniversaryPassword) && meetingDate.format(MEETING_DATE_FORMAT) === anniversaryPassword;
}

// Rung ô nhập bằng Web Animations API — chạy lại được mỗi lần sai, kể cả khi
// giá trị không đổi (class CSS thì chỉ chạy được một lần).
function shake(el) {
  if (!el || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  el.animate(
    [
      { transform: "translateX(0)" },
      { transform: "translateX(-6px)" },
      { transform: "translateX(6px)" },
      { transform: "translateX(-4px)" },
      { transform: "translateX(4px)" },
      { transform: "translateX(0)" },
    ],
    { duration: 420, easing: "ease-out" }
  );
}

// antd ở chế độ tối, đồng bộ màu với design system (styles/index.css).
const loginTheme = {
  algorithm: antdTheme.darkAlgorithm,
  token: {
    colorPrimary: "#fb7185",
    colorBgContainer: "rgba(255,255,255,0.04)",
    colorBgElevated: "#211727",
    colorBorder: "rgba(255,255,255,0.12)",
    colorText: "#f6e9ee",
    colorTextPlaceholder: "#a08d99",
    colorTextLabel: "#cdbcc7",
    colorError: "#fda4af",
    borderRadius: 14,
    controlHeightLG: 52,
    fontSize: 15,
    fontFamily: "'Be Vietnam Pro', system-ui, sans-serif",
  },
  components: {
    Input: { activeShadow: "0 0 0 4px rgba(251,113,133,0.15)", hoverBorderColor: "rgba(251,113,133,0.5)" },
    DatePicker: { activeShadow: "0 0 0 4px rgba(251,113,133,0.15)", hoverBorderColor: "rgba(251,113,133,0.5)" },
    Form: { labelColor: "#cdbcc7", verticalLabelPadding: "0 0 6px" },
  },
};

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
          src={heroBackground}
          alt=""
          fetchPriority="high"
          className="animate-ken-burns h-full w-full object-cover"
        />
      ) : (
        <div className="h-full w-full bg-[radial-gradient(80%_60%_at_30%_30%,rgba(225,29,72,0.35),transparent),radial-gradient(60%_60%_at_80%_80%,rgba(230,196,138,0.2),transparent)]" />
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

// Form.Item truyền value/onChange xuống con trực tiếp — bọc DatePicker trong
// div có ref để rung cả ô mà không phải remount (sẽ mất giá trị đang chọn).
function DatePickerShake({ innerRef, ...props }) {
  return (
    <div ref={innerRef}>
      <DatePicker
        {...props}
        size="large"
        className="w-full"
        format={MEETING_DATE_FORMAT}
        placeholder="DD/MM/YYYY"
        suffixIcon={<CalendarHeart className="h-4 w-4 text-dusk" aria-hidden="true" />}
      />
    </div>
  );
}

function LoginCard({ anniversaryPassword, settingsReady, settingsError, onRetry }) {
  const navigate = useNavigate();
  const { notification } = AntdApp.useApp();
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const dateRef = useRef(null);
  // Không khoá nút theo việc đã điền đủ hay chưa: ô ngày của antd chỉ chốt giá
  // trị khi nhấn Enter hoặc rời ô — nếu khoá nút, người gõ ngày rồi bấm thẳng
  // nút sẽ không bấm được. Thiếu ô nào thì Form tự báo lỗi ngay dưới ô đó.
  const canSubmit = settingsReady;

  async function handleLogin(formValues) {
    if (!isMeetingDateValid(formValues.meetingDate, anniversaryPassword)) {
      shake(dateRef.current);
      form.setFields([{ name: "meetingDate", errors: ["Ngày này chưa đúng rồi, nhớ lại xem nào"] }]);
      return;
    }

    setSubmitting(true);
    const { token, tenant, error } = await loginRequest({
      username: formValues.username.trim(),
      password: formValues.password,
    });

    if (error) {
      setSubmitting(false);
      notification.error({ title: "Không thể đăng nhập", description: error, placement: "top" });
      return;
    }

    setAuthenticated(token, tenant);
    setLeaving(true);
    await wait(450);
    navigate("/home", { replace: true });
  }

  // Gõ ngày rồi bấm thẳng nút: form kiểm tra ngay lúc bấm, trước khi ô ngày kịp
  // chốt giá trị (antd chốt khi ô mất focus) → tưởng ô ngày trống, rồi lỗi tự
  // biến mất khi giá trị được chốt — người dùng thấy "bấm không ăn". Nếu chỉ
  // thiếu đúng ô ngày, chờ một nhịp rồi gửi lại một lần.
  const retriedRef = useRef(false);
  function handleFinishFailed({ errorFields }) {
    const onlyDate = errorFields.length === 1 && errorFields[0].name[0] === "meetingDate";
    if (!onlyDate || retriedRef.current) {
      retriedRef.current = false;
      return;
    }
    retriedRef.current = true;
    setTimeout(() => {
      if (form.getFieldValue("meetingDate")) form.submit();
      else retriedRef.current = false;
    }, 50);
  }

  return (
    <div className={`w-full max-w-[420px] transition-[opacity,transform] duration-500 ${leaving ? "translate-y-2 opacity-0" : "opacity-100"}`}>
      <div className="animate-fade-in-up">
        <p className="text-xs font-medium uppercase tracking-[0.32em] text-gold">Không gian riêng</p>
        <h1 className="mt-3 font-display text-5xl font-medium leading-none text-blush">Chào mừng về nhà</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-mist">
          Nơi này chỉ dành cho hai người. Đăng nhập để mở lại những kỷ niệm của mình.
        </p>

        <Form
          form={form}
          layout="vertical"
          requiredMark={false}
          onFinish={(values) => {
            retriedRef.current = false;
            handleLogin(values);
          }}
          onFinishFailed={handleFinishFailed}
          autoComplete="on"
          className="!mt-9"
        >
          <Form.Item name="username" label="Tên đăng nhập" rules={[{ required: true, message: "Vui lòng nhập tên đăng nhập" }]}>
            <Input
              size="large"
              autoComplete="username"
              prefix={<User className="mr-1 h-4 w-4 text-dusk" aria-hidden="true" />}
              placeholder="Tên đăng nhập"
            />
          </Form.Item>

          <Form.Item name="password" label="Mật khẩu" rules={[{ required: true, message: "Vui lòng nhập mật khẩu" }]}>
            <Input.Password
              size="large"
              autoComplete="current-password"
              prefix={<KeyRound className="mr-1 h-4 w-4 text-dusk" aria-hidden="true" />}
              placeholder="Mật khẩu"
            />
          </Form.Item>

          <Form.Item
            name="meetingDate"
            label="Ngày đầu tiên gặp nhau"
            extra={<span className="text-xs text-dusk">Câu hỏi bí mật chỉ hai đứa biết</span>}
            rules={[{ required: true, message: "Vui lòng chọn ngày gặp nhau" }]}
          >
            <DatePickerShake innerRef={dateRef} />
          </Form.Item>

          <button type="submit" disabled={!canSubmit || submitting} className="btn-primary mt-4 w-full py-3.5 text-base">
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
            <div role="alert" className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-rose-300/20 bg-rose-500/10 px-4 py-3">
              <p className="text-sm text-rose-100">Chưa kết nối được máy chủ.</p>
              <button type="button" onClick={onRetry} className="btn-ghost shrink-0 !min-h-10 !px-3.5 !text-xs">
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Thử lại
              </button>
            </div>
          )}
        </Form>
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
        // Không đặt settings = {} — nếu không, ngày kỷ niệm thành "" và mọi lần
        // đăng nhập đều bị báo sai ngày thay vì báo lỗi máy chủ.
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
    anniversaryPassword: settings?.anniversary_password || "",
  };
}

function LoginScreen() {
  const { ready, error, retry, coupleInfo, heroBackground, anniversaryPassword } = usePublicSettings();

  return (
    <div className="relative flex min-h-svh w-full flex-col bg-night text-blush md:h-svh md:flex-row md:overflow-hidden">
      <Showcase coupleInfo={coupleInfo} heroBackground={heroBackground} />
      <main className="relative flex w-full flex-1 items-center justify-center px-6 py-12 sm:px-10 md:w-[44%] md:overflow-y-auto lg:w-[40%]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_50%_at_80%_10%,rgba(190,18,60,0.18),transparent)]"
        />
        <LoginCard
          anniversaryPassword={anniversaryPassword}
          settingsReady={ready}
          settingsError={error}
          onRetry={retry}
        />
      </main>
    </div>
  );
}

export default function Login() {
  return (
    <ConfigProvider theme={loginTheme} locale={viVN}>
      <AntdApp>
        <LoginScreen />
      </AntdApp>
    </ConfigProvider>
  );
}
