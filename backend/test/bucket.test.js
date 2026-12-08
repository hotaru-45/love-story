const test = require('node:test');
const assert = require('node:assert/strict');
const { chapterFromBucket, cleanBucketTitle, BUCKET_CATEGORIES } = require('../graphql/utils/bucket');

test('chapterFromBucket dựng chương từ việc đã làm', () => {
  assert.deepEqual(chapterFromBucket({ title: 'Đi Đà Lạt' }, { done_at: '2026-12-20', note: '', photo: 'abc' }), {
    date: '20/12/2026',
    title: 'Đi Đà Lạt',
    content: 'Đi Đà Lạt',
    mood: 'happy',
    image: 'abc',
    has_voice_note: false,
    locked: false,
  });
  assert.equal(chapterFromBucket({ title: 'A' }, { done_at: '2026-12-20', note: 'Vui lắm', photo: '' }).content, 'Vui lắm');
});

test('cleanBucketTitle', () => {
  assert.throws(() => cleanBucketTitle('  '), /trống/);
  assert.throws(() => cleanBucketTitle('x'.repeat(121)), /120/);
  assert.equal(cleanBucketTitle('  Ngắm bình minh '), 'Ngắm bình minh');
});

test('BUCKET_CATEGORIES', () => {
  assert.deepEqual(BUCKET_CATEGORIES, ['travel', 'food', 'experience', 'home', 'other']);
});

test('chapter_id "pending" (đang tạo chương) không bao giờ lộ ra client', () => {
  const { publicChapterId } = require('../graphql/utils/bucket');
  assert.equal(publicChapterId('pending'), '');
  assert.equal(publicChapterId(''), '');
  assert.equal(publicChapterId(undefined), '');
  assert.equal(publicChapterId('abc123'), 'abc123');
});
