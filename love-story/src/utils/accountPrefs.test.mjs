import test from 'node:test'
import assert from 'node:assert/strict'
import { claimPrefs, markSaved, mergeAccount } from './accountPrefs.js'

const D = { theme: 'rose', ambience: 'hearts', music: true, reducedMotion: false, performanceMode: false }
const remote = (values, can_save = true) => ({ can_save, values })

test('cài đặt của tài khoản thắng bản trên máy, trừ mục chưa gửi được', () => {
  const got = mergeAccount({ ...D, theme: 'forest', owner: 'a', unsaved: { ambience: 'snow' } }, 'a', remote({ theme: 'ocean', ambience: 'mai', music: false, performanceMode: null }), D)
  assert.deepEqual(got, { theme: 'ocean', ambience: 'snow', music: false, reducedMotion: false, performanceMode: false, owner: 'a', unsaved: { ambience: 'snow' } })
})

test('lựa chọn từ hồi lưu theo máy được đưa lên tài khoản chưa có gì, bỏ qua mục giảm hiệu ứng bản cũ tự bật', () => {
  assert.deepEqual(mergeAccount({ ...D, theme: 'ocean', music: false }, 'a', remote(null), D).unsaved, { theme: 'ocean', music: false })
  assert.equal(mergeAccount({ ...D, reducedMotion: true, performanceMode: true }, 'a', remote(null), D).unsaved, null)
  assert.equal(claimPrefs({ ...D, performanceMode: true, unsaved: { performanceMode: true } }, 'a', D).performanceMode, true)
})

test('tài khoản đã có cài đặt: bỏ lựa chọn cũ của máy', () => {
  const got = mergeAccount({ ...D, ambience: 'snow' }, 'a', remote({ theme: 'ocean' }), D)
  assert.equal(got.ambience, 'hearts')
  assert.equal(got.theme, 'ocean')
})

test('đổi tài khoản trên cùng máy không mang cài đặt của người trước theo', () => {
  const before = { ...D, theme: 'ocean', music: false, owner: 'a', unsaved: { theme: 'ocean' } }
  assert.deepEqual(mergeAccount(before, 'b', remote(null), D), { ...D, owner: 'b', unsaved: null })
  assert.equal(claimPrefs(before, 'a', D), before)
})

test('tài khoản xem chỉ giữ trên máy', () => {
  const got = mergeAccount({ ...D, theme: 'ocean', owner: 'v', unsaved: { theme: 'ocean' } }, 'v', remote(null, false), D)
  assert.equal(got.theme, 'ocean')
  assert.equal(got.unsaved, null)
})

test('mục đổi tiếp trong lúc đang gửi vẫn chờ lưu', () => {
  assert.deepEqual(markSaved({ unsaved: { theme: 'moon', hue: 5 } }, { theme: 'ocean', hue: 5 }).unsaved, { theme: 'moon' })
  assert.equal(markSaved({ unsaved: { hue: 5 } }, { hue: 5 }).unsaved, null)
})
