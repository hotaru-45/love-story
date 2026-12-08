const test = require('node:test');
const assert = require('node:assert/strict');
const { MOODS, cleanMood } = require('../graphql/utils/moods');

test('MOODS đúng 6 cảm xúc + rỗng', () => {
  assert.deepEqual(MOODS, ['', 'happy', 'loving', 'calm', 'tired', 'sad', 'missing']);
});

test('cleanMood', () => {
  assert.throws(() => cleanMood('angry'), /Cảm xúc không hợp lệ/);
  assert.equal(cleanMood(undefined), '');
  assert.equal(cleanMood(null), '');
  assert.equal(cleanMood('calm'), 'calm');
  assert.equal(cleanMood(''), '');
});
