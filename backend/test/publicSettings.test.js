const test = require('node:test');
const assert = require('node:assert/strict');
const { fieldsOf } = require('./_schema');

test('LoveStoryPublicSettings không có anniversary_password', () => {
  const fields = fieldsOf('LoveStoryPublicSettings');
  assert.ok(!fields.includes('anniversary_password'));
  assert.ok(fields.includes('start_date'));
});

test('LoveStorySettings (sau đăng nhập) vẫn giữ anniversary_password', () => {
  assert.ok(fieldsOf('LoveStorySettings').includes('anniversary_password'));
});
