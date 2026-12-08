const test = require('node:test');
const assert = require('node:assert/strict');
const { runDailyJobs, hasJobError } = require('../services/dailyJobs');

test('một job lỗi không chặn job sau', async () => {
  const seen = [];
  const jobs = new Map([
    ['A', async () => { throw new Error('hỏng'); }],
    ['B', async (ctx) => { seen.push(ctx); return { ok: true }; }],
  ]);
  const r = await runDailyJobs({ force: true }, { findTenant: async () => 'lovestory', jobs, today: '2026-12-08' });
  assert.deepEqual(r, { A: { error: 'hỏng' }, B: { ok: true } });
  assert.deepEqual(seen[0], { tenant: 'lovestory', today: '2026-12-08', force: true, test: false });
});

test('không có tenant thì không chạy job nào', async () => {
  const jobs = new Map([['A', async () => ({ ok: true })]]);
  const r = await runDailyJobs({}, { findTenant: async () => null, jobs });
  assert.deepEqual(r, { skipped: 'không có tenant' });
  // Thiếu tenant thì thử lại cũng vô ích → không tính là lỗi (endpoint trả 200).
  assert.equal(hasJobError(r), false);
});
