// "Trang trí": bộ màu, nền, hiệu ứng bay và phông tiêu đề do mỗi người tự chọn.
// Lưu theo tài khoản (hooks/useAccountPrefs.js). Component không cần biết gì: mọi màu
// đều đi qua token --color-* ở styles/index.css, ở đây chỉ ghi đè token đó.

// `accent`/`base`/`gold`/`aura`: góc màu OKLCH của màu nhấn, nền, chữ phụ và quầng
// sáng thứ hai. `tint`: độ đậm của màu nhấn (1 = đậm như hồng gốc).
export const THEMES = [
  { id: 'rose', label: 'Hồng đêm', swatch: ['#0d0a10', '#fb7185', '#e6c48a'] },
  { id: 'sunset', label: 'Hoàng hôn', accent: 45, base: 25, gold: 85, aura: 5 },
  { id: 'sakura', label: 'Anh đào', accent: 350, base: 340, gold: 20, aura: 310, tint: 0.8 },
  { id: 'lavender', label: 'Oải hương', accent: 300, base: 295, gold: 340, aura: 250 },
  { id: 'ocean', label: 'Biển đêm', accent: 240, base: 250, gold: 90, aura: 190 },
  { id: 'forest', label: 'Rừng khuya', accent: 155, base: 165, gold: 95, aura: 200 },
  { id: 'moon', label: 'Ánh trăng', accent: 265, base: 265, gold: 85, aura: 285, tint: 0.3 },
  { id: 'custom', label: 'Tự pha' },
]

export const BACKDROPS = [
  { id: 'glow', label: 'Ánh dịu' },
  { id: 'aurora', label: 'Cực quang' },
  { id: 'stars', label: 'Trời sao' },
  { id: 'hearts', label: 'Hoạ tiết tim' },
]

export const AMBIENCES = [
  { id: 'hearts', label: 'Tim bay' },
  { id: 'petals', label: 'Cánh đào' },
  { id: 'mai', label: 'Hoa mai' },
  { id: 'fireflies', label: 'Đom đóm' },
  { id: 'leaves', label: 'Lá thu' },
  { id: 'snow', label: 'Tuyết' },
  { id: 'season', label: 'Theo mùa' },
  { id: 'none', label: 'Tắt' },
]

// Chỉ chọn phông có đủ dấu tiếng Việt. `css`: tải thêm khi được chọn.
export const HEADING_FONTS = [
  { id: 'playfair', label: 'Cổ điển' },
  { id: 'lora', label: 'Trang sách', family: 'Lora', css: 'Lora:ital,wght@0,400..600;1,400..600' },
  { id: 'dancing', label: 'Viết tay', family: 'Dancing Script', css: 'Dancing+Script:wght@400..600' },
  { id: 'quicksand', label: 'Tròn trịa', family: 'Quicksand', css: 'Quicksand:wght@400..600' },
]

export const DEFAULT_APPEARANCE = { theme: 'rose', hue: 200, backdrop: 'glow', ambience: 'hearts', headingFont: 'playfair' }

const known = (list, id, fallback) => (list.some((x) => x.id === id) ? id : fallback)

// Dữ liệu trong localStorage có thể cũ hoặc hỏng: giá trị lạ rơi về mặc định.
export function cleanAppearance(prefs) {
  const p = prefs || {}
  const d = DEFAULT_APPEARANCE
  const hue = Number(p.hue)
  return {
    theme: known(THEMES, p.theme, d.theme),
    hue: p.hue != null && Number.isFinite(hue) ? Math.min(360, Math.max(0, Math.round(hue))) : d.hue,
    backdrop: known(BACKDROPS, p.backdrop, d.backdrop),
    ambience: known(AMBIENCES, p.ambience, d.ambience),
    headingFont: known(HEADING_FONTS, p.headingFont, d.headingFont),
  }
}

// Mùa ở Việt Nam, tháng tính từ 0.
export function seasonalAmbience(month = new Date().getMonth()) {
  if (month === 11) return 'snow'
  if (month <= 1) return 'mai'
  if (month <= 3) return 'petals'
  if (month <= 7) return 'fireflies'
  return 'leaves'
}

/* ---------- Pha màu ---------- */

function oklchToLinear(l, c, h) {
  const a = c * Math.cos((h * Math.PI) / 180)
  const b = c * Math.sin((h * Math.PI) / 180)
  const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S,
    -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S,
    -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S,
  ]
}

// Màu ngoài khả năng của màn hình: giảm dần độ đậm, giữ nguyên sắc và độ sáng.
function fit(l, c, h) {
  let chroma = c
  let rgb = oklchToLinear(l, chroma, h)
  while (chroma > 0 && rgb.some((v) => v < -0.0005 || v > 1.0005)) {
    chroma = Math.max(0, chroma - 0.004)
    rgb = oklchToLinear(l, chroma, h)
  }
  return rgb.map((v) => Math.min(1, Math.max(0, v)))
}

const luminance = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b
const toHex = (rgb) =>
  '#' +
  rgb
    .map((v) => Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)).toString(16).padStart(2, '0'))
    .join('')

function mix(l, c, h, contrastWithWhite = 0) {
  let light = l
  let rgb = fit(light, c, h)
  while (contrastWithWhite && 1.05 / (luminance(rgb) + 0.05) < contrastWithWhite) {
    light -= 0.005
    rgb = fit(light, c, h)
  }
  return toHex(rgb)
}

// Thang màu hồng gốc của Tailwind (độ sáng, độ đậm). Số thứ ba: tương phản tối
// thiểu với chữ trắng, vì cùng độ sáng thì xanh lá/vàng chói hơn hồng.
const SCALE = {
  50: [0.969, 0.015],
  100: [0.941, 0.03],
  200: [0.892, 0.058],
  300: [0.81, 0.117],
  400: [0.712, 0.194],
  500: [0.645, 0.246, 3.6],
  600: [0.586, 0.253, 4.6],
  700: [0.514, 0.222, 5.8],
  800: [0.455, 0.188],
  900: [0.41, 0.159],
  950: [0.271, 0.105],
}

function themeSpec({ theme, hue }) {
  if (theme === 'custom') return { accent: hue, base: hue, gold: 85, aura: (hue + 50) % 360 }
  return THEMES.find((t) => t.id === theme)
}

// null = bộ màu gốc, dùng thẳng token trong CSS.
export function themeColors(appearance) {
  if (appearance.theme === 'rose') return null
  const { accent, base, gold, aura, tint = 1 } = themeSpec(appearance)
  const colors = {}
  for (const [step, [l, c, contrast]] of Object.entries(SCALE)) colors[`rose-${step}`] = mix(l, c * tint, accent, contrast)
  return Object.assign(colors, {
    night: mix(0.155, 0.022, base),
    'plum-950': mix(0.175, 0.027, base),
    'plum-900': mix(0.2, 0.034, base),
    'plum-800': mix(0.235, 0.042, base),
    'plum-700': mix(0.285, 0.052, base),
    blush: mix(0.945, 0.016, accent),
    mist: mix(0.815, 0.026, accent),
    dusk: mix(0.68, 0.03, accent),
    gold: mix(0.84, 0.085, gold),
    'gold-soft': mix(0.915, 0.05, gold),
    aura: mix(0.6, 0.18, aura),
  })
}

export function themeSwatch(theme, hue) {
  if (theme.swatch) return theme.swatch
  const c = themeColors({ theme: theme.id, hue })
  return [c.night, c['rose-400'], c.gold]
}

/* ---------- Áp lên trang ---------- */

const NIGHT = '#0d0a10'
const touched = new Set()
let latest = DEFAULT_APPEARANCE
let paused = false

function loadFont(font) {
  if (!font?.css || document.getElementById(`font-${font.id}`)) return
  const link = document.createElement('link')
  link.id = `font-${font.id}`
  link.rel = 'stylesheet'
  link.href = `https://fonts.googleapis.com/css2?family=${font.css}&display=swap`
  document.head.append(link)
}

export function applyAppearance(appearance = latest) {
  latest = appearance
  const colors = paused ? null : themeColors(appearance)
  const font = paused ? null : HEADING_FONTS.find((f) => f.id === appearance.headingFont)
  const { style } = document.documentElement
  for (const name of touched) style.removeProperty(name)
  touched.clear()
  const set = (name, value) => {
    style.setProperty(name, value)
    touched.add(name)
  }
  for (const [name, value] of Object.entries(colors || {})) set(`--color-${name}`, value)
  if (font?.family) {
    loadFont(font)
    set('--font-display', `'${font.family}', 'Playfair Display', 'Be Vietnam Pro', serif`)
  }
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', colors?.night || NIGHT)
}

// Trang có diện mạo riêng (Sổ nợ) tạm trả về màu và phông gốc. Trả về hàm bật lại.
export function pauseAppearance() {
  paused = true
  applyAppearance()
  return () => {
    paused = false
    applyAppearance()
  }
}
