const test = require('node:test');
const assert = require('node:assert/strict');
const { shapeCapsuleForViewer, validateOpenAt } = require('../graphql/utils/capsuleView');

const doc = {
  _id: 'c1',
  title: 'Gửi em 1 năm',
  content: 'Bí mật',
  author_id: 'u-male',
  author_partner: 'male',
  author_name: 'Duy',
  open_at: '2026-12-24',
  read_by: [],
  created_at: new Date('2026-12-08T03:00:00Z'),
};
const her = { _id: 'u-female', partner: 'female' };
const him = { _id: 'u-male', partner: 'male' };

test('người nhận không thấy nội dung khi thư còn khoá', () => {
  const v = shapeCapsuleForViewer(doc, her, '2026-12-23');
  assert.equal(v.locked, true);
  assert.equal(v.content, null);
  assert.equal(v.days_left, 1);
  assert.equal(v.is_mine, false);
  assert.equal(v.unread, false);
});

test('người viết thấy nội dung dù còn khoá', () => {
  const v = shapeCapsuleForViewer(doc, him, '2026-12-23');
  assert.equal(v.locked, true);
  assert.equal(v.content, 'Bí mật');
  assert.equal(v.is_mine, true);
});

test('đúng ngày mở (giờ VN) người nhận đọc được và thư là chưa đọc', () => {
  const v = shapeCapsuleForViewer(doc, her, '2026-12-24');
  assert.equal(v.locked, false);
  assert.equal(v.content, 'Bí mật');
  assert.equal(v.days_left, 0);
  assert.equal(v.unread, true);
});

test('đã đọc thì không còn unread', () => {
  const v = shapeCapsuleForViewer({ ...doc, read_by: ['female'] }, her, '2026-12-25');
  assert.equal(v.unread, false);
});

test('validateOpenAt', () => {
  assert.throws(() => validateOpenAt('2026-12-08', '2026-12-08'), /sau hôm nay/);
  assert.throws(() => validateOpenAt('24/12/2026', '2026-12-08'), /không hợp lệ/);
  assert.throws(() => validateOpenAt('2026-02-30', '2026-01-08'), /không hợp lệ/);
  assert.equal(validateOpenAt('2026-12-09', '2026-12-08'), '2026-12-09');
});

test('file ghi âm của thư còn khoá không lộ cho người nhận', () => {
  const withVoice = { ...doc, voice: 'voice-id' };
  assert.equal(shapeCapsuleForViewer(withVoice, her, '2026-12-23').voice, null);
  assert.equal(shapeCapsuleForViewer(withVoice, him, '2026-12-23').voice, 'voice-id');
  assert.equal(shapeCapsuleForViewer(withVoice, her, '2026-12-24').voice, 'voice-id');
  assert.equal(shapeCapsuleForViewer(doc, her, '2026-12-24').voice, null);
});
