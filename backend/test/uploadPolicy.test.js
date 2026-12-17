const test = require('node:test');
const assert = require('node:assert/strict');
const { isAllowedUpload, MAX_UPLOAD_BYTES } = require('../router/utils/uploadPolicy');
const { fieldsOf } = require('./_schema');

test('isAllowedUpload nhận ảnh và âm thanh', () => {
  for (const m of ['image/png', 'image/jpeg', 'audio/webm;codecs=opus', 'audio/mp4', 'audio/mpeg', 'video/webm']) {
    assert.equal(isAllowedUpload(m), true, m);
  }
});

test('isAllowedUpload chặn file lạ', () => {
  for (const m of ['application/pdf', 'application/x-msdownload', 'text/html', 'video/mp4', '', undefined, null]) {
    assert.equal(isAllowedUpload(m), false, String(m));
  }
});

test('giới hạn upload 15 MB', () => {
  assert.equal(MAX_UPLOAD_BYTES, 15 * 1024 * 1024);
});

test('schema: chương và thư hẹn giờ có FILE_VOICE', () => {
  assert.ok(fieldsOf('StoryChapter').includes('FILE_VOICE'));
  assert.ok(fieldsOf('TimeCapsule').includes('FILE_VOICE'));
});
