import test from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_APPEARANCE, THEMES, cleanAppearance, seasonalAmbience, themeColors } from './theme.js'

const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m)
  return (x + 0.05) / (y + 0.05)
}

function check(name, c) {
  for (const [key, hex] of Object.entries(c)) assert.match(hex, /^#[0-9a-f]{6}$/, `${name} ${key}`)
  for (const text of ['blush', 'mist', 'dusk', 'gold', 'rose-200', 'rose-300', 'rose-400'])
    for (const bg of ['night', 'plum-900', 'plum-800'])
      assert.ok(contrast(c[text], c[bg]) >= 4.5, `${name}: ${text} trên ${bg} = ${contrast(c[text], c[bg]).toFixed(2)}`)
  for (const bg of ['rose-600', 'rose-700']) assert.ok(contrast('#ffffff', c[bg]) >= 4.5, `${name}: chữ trắng trên ${bg}`)
}

test('mọi bộ màu có sẵn đều đủ tương phản', () => {
  for (const t of THEMES.filter((x) => !['rose', 'custom'].includes(x.id))) check(t.id, themeColors({ theme: t.id }))
})

test('màu tự pha đủ tương phản ở mọi vị trí thanh kéo', () => {
  for (let hue = 0; hue <= 360; hue += 1) check(`hue ${hue}`, themeColors({ theme: 'custom', hue }))
})

test('bộ màu gốc không ghi đè gì', () => assert.equal(themeColors(DEFAULT_APPEARANCE), null))

test('cài đặt cũ hoặc hỏng rơi về mặc định', () => {
  assert.deepEqual(cleanAppearance(undefined), DEFAULT_APPEARANCE)
  assert.deepEqual(cleanAppearance({ music: true }), DEFAULT_APPEARANCE)
  assert.deepEqual(cleanAppearance({ theme: 'x', hue: 'abc', backdrop: 1, ambience: null, headingFont: {} }), DEFAULT_APPEARANCE)
  assert.equal(cleanAppearance({ hue: 999 }).hue, 360)
  assert.equal(cleanAppearance({ hue: 0 }).hue, 0)
})

test('hiệu ứng theo mùa có đủ 12 tháng', () => {
  assert.deepEqual(
    Array.from({ length: 12 }, (_, m) => seasonalAmbience(m)),
    ['mai', 'mai', 'petals', 'petals', 'fireflies', 'fireflies', 'fireflies', 'fireflies', 'leaves', 'leaves', 'leaves', 'snow'],
  )
})
