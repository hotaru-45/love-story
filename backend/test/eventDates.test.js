const test = require('node:test');
const assert = require('node:assert/strict');
const { nextOccurrence, autoMilestones, daysLeft, reminderKeyFor } = require('../graphql/utils/eventDates');

test('mốc tự sinh trước kỷ niệm 1 năm: chỉ mốc năm, không có "Tròn 12 tháng"', () => {
  const list = autoMilestones('2025-12-24', '2026-12-08');
  assert.ok(list.some((m) => m.title === 'Kỷ niệm 1 năm' && m.date === '2026-12-24' && m.auto && m.kind === 'anniversary'));
  assert.ok(!list.some((m) => /12 tháng/.test(m.title)));
});

test('mốc tháng rơi vào ngày không tồn tại thì lùi về cuối tháng', () => {
  const list = autoMilestones('2026-01-31', '2026-02-10');
  const month = list.find((m) => /tháng/.test(m.title));
  assert.equal(month.date, '2026-02-28');
  assert.equal(month.title, 'Tròn 1 tháng yêu');
});

test('đúng ngày tròn tháng thì mốc là hôm nay', () => {
  const list = autoMilestones('2025-12-24', '2026-11-24');
  assert.ok(list.some((m) => m.title === 'Tròn 11 tháng yêu' && m.date === '2026-11-24'));
});

test('nextOccurrence', () => {
  assert.equal(nextOccurrence({ date: '2024-02-29', repeat_yearly: true }, '2026-01-01'), '2026-02-28');
  assert.equal(nextOccurrence({ date: '2024-02-29', repeat_yearly: true }, '2028-01-01'), '2028-02-29');
  assert.equal(nextOccurrence({ date: '2026-12-01', repeat_yearly: false }, '2026-12-08'), null);
  assert.equal(nextOccurrence({ date: '2026-12-08', repeat_yearly: false }, '2026-12-08'), '2026-12-08');
  assert.equal(nextOccurrence({ date: '2020-03-05', repeat_yearly: true }, '2026-12-08'), '2027-03-05');
});

test('daysLeft theo ngày VN', () => {
  assert.equal(daysLeft('2026-12-24', '2026-12-08'), 16);
  assert.equal(daysLeft('2026-12-08', '2026-12-08'), 0);
});

test('reminderKeyFor', () => {
  const e = { date: '2026-12-10', remind_days_before: 1, repeat_yearly: false };
  assert.equal(reminderKeyFor(e, '2026-12-09'), '2026-12-10');
  assert.equal(reminderKeyFor(e, '2026-12-10'), '2026-12-10#0');
  assert.equal(reminderKeyFor(e, '2026-12-08'), null);
  assert.equal(reminderKeyFor({ ...e, remind_days_before: 0 }, '2026-12-09'), null);
});

test('sự kiện hằng năm bắt đầu ở tương lai không hiện sớm 1 năm', () => {
  assert.equal(nextOccurrence({ date: '2028-06-01', repeat_yearly: true }, '2026-12-08'), '2028-06-01');
  assert.equal(nextOccurrence({ date: '2027-01-05', repeat_yearly: true }, '2026-12-08'), '2027-01-05');
});
