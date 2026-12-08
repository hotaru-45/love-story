const test = require('node:test');
const assert = require('node:assert/strict');
const { parseChapterDate, matchesOnThisDay, excerpt } = require('../graphql/utils/onThisDay');

test('parseChapterDate', () => {
  assert.equal(parseChapterDate('24/06/2026'), '2026-06-24');
  assert.equal(parseChapterDate('???'), null);
  assert.equal(parseChapterDate('31/02/2026'), null);
});

test('matchesOnThisDay cùng ngày tháng trước', () => {
  assert.deepEqual(matchesOnThisDay('2026-11-08', '2026-12-08'), { match: true, months_ago: 1 });
  assert.deepEqual(matchesOnThisDay('2025-12-08', '2026-12-08'), { match: true, months_ago: 12 });
  assert.equal(matchesOnThisDay('2026-12-08', '2026-12-08').match, false);
  assert.equal(matchesOnThisDay('2026-11-09', '2026-12-08').match, false);
});

test('matchesOnThisDay ngày cuối tháng khớp các ngày lớn hơn', () => {
  assert.deepEqual(matchesOnThisDay('2026-01-31', '2026-02-28'), { match: true, months_ago: 1 });
  assert.deepEqual(matchesOnThisDay('2026-01-29', '2026-02-28'), { match: true, months_ago: 1 });
  assert.equal(matchesOnThisDay('2026-01-30', '2026-02-27').match, false);
  assert.equal(matchesOnThisDay('2027-01-31', '2026-02-28').match, false);
});

test('excerpt cắt ở ranh giới từ', () => {
  assert.equal(excerpt('ngắn', 160), 'ngắn');
  const long = 'một hai ba bốn năm sáu bảy tám chín mười';
  const r = excerpt(long, 12);
  assert.ok(r.endsWith('…'));
  assert.ok(r.length <= 13);
  assert.ok(!/\s…$/.test(r));
  assert.equal(r, 'một hai ba…');
});
