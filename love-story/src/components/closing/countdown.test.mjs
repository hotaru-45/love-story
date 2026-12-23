import test from 'node:test'
import assert from 'node:assert/strict'
import { CLOSING_DEADLINE, timeLeft } from './countdown.js'

test('mốc là 23:59:59 ngày 24/12/2026 giờ VN (+07)', () => {
  assert.equal(CLOSING_DEADLINE, Date.UTC(2026, 11, 24, 16, 59, 59))
})

test('còn 37 giờ thì hiện 37 giờ, không quấn về 0', () => {
  const now = CLOSING_DEADLINE - (37 * 3600 + 5 * 60 + 9) * 1000
  assert.deepEqual(timeLeft(now), { active: true, h: 37, m: 5, s: 9 })
})

test('đúng mốc và sau mốc thì tắt', () => {
  assert.equal(timeLeft(CLOSING_DEADLINE).active, false)
  assert.equal(timeLeft(CLOSING_DEADLINE + 1).active, false)
})

test('còn 500ms vẫn active, hiển thị 0 giây', () => {
  assert.deepEqual(timeLeft(CLOSING_DEADLINE - 500), { active: true, h: 0, m: 0, s: 0 })
})
