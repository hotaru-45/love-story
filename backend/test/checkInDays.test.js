const test = require('node:test');
const assert = require('node:assert/strict');
const { groupDays } = require('../graphql/utils/moods');

test('groupDays gộp theo ngày kèm cảm xúc', () => {
  const days = groupDays([
    { date: '2026-12-01', partner: 'male', mood: 'happy' },
    { date: '2026-12-01', partner: 'female', mood: '' },
  ]);
  assert.deepEqual(days, [{ date: '2026-12-01', male: true, female: true, male_mood: 'happy', female_mood: '' }]);
});

test('groupDays sắp theo ngày, thiếu mood (bản ghi cũ) thành rỗng', () => {
  const days = groupDays([
    { date: '2026-12-02', partner: 'female' },
    { date: '2026-12-01', partner: 'male', mood: 'sad' },
  ]);
  assert.deepEqual(days.map((d) => d.date), ['2026-12-01', '2026-12-02']);
  assert.deepEqual(days[1], { date: '2026-12-02', male: false, female: true, male_mood: '', female_mood: '' });
});
