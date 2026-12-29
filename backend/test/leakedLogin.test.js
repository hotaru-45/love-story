const test = require('node:test');
const assert = require('node:assert/strict');
const { isLeakedLogin } = require('../graphql/utils/leakedLogin');

test('production: chặn mật khẩu mặc định đã lộ, không chặn mật khẩu khác', () => {
  assert.equal(isLeakedLogin('love', '123456', 'production'), true);
  assert.equal(isLeakedLogin('sadmin', 'sadmin', 'production'), true);
  assert.equal(isLeakedLogin('love', 'mat-khau-moi', 'production'), false);
  assert.equal(isLeakedLogin('LHKD', '123456', 'production'), false);
  assert.equal(isLeakedLogin('constructor', undefined, 'production'), false);
});

test('local vẫn đăng nhập được để dev', () => {
  assert.equal(isLeakedLogin('love', '123456', 'dev'), false);
});
