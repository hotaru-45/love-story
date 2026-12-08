const test = require('node:test');
const assert = require('node:assert/strict');
const { shouldResetReminder } = require('../graphql/utils/eventDates');
const { hasJobError } = require('../services/dailyJobs');
const { delivered } = require('../services/notify');

test('sửa tên sự kiện không reset khoá nhắc', () => {
  const prev = { date: '2026-12-10', repeat_yearly: false };
  assert.equal(shouldResetReminder(prev, { title: 'Mới', date: '2026-12-10', repeat_yearly: false }), false);
  assert.equal(shouldResetReminder(prev, { date: '2026-12-11' }), true);
  assert.equal(shouldResetReminder(prev, { repeat_yearly: true }), true);
});

test('hasJobError phát hiện job lỗi để endpoint trả 500 cho workflow thử lại', () => {
  assert.equal(hasJobError({ a: { sent: true }, b: { opened: 0 } }), false);
  assert.equal(hasJobError({ a: { error: 'smtp' }, b: { ok: true } }), true);
  assert.equal(hasJobError({ error: 'không có tenant' }), true);
});

test('delivered: không gửi được gì thì phải gỡ khoá để lần sau thử lại', () => {
  assert.equal(delivered([{ mail: false, push: 0 }]), false);
  assert.equal(delivered([{ mail: false, push: 0 }, { mail: true, push: 0 }]), true);
  assert.equal(delivered([{ mail: false, push: 2 }]), true);
});
