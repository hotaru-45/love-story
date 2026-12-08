const test = require('node:test');
const assert = require('node:assert/strict');
const { requirePartner, otherPartner } = require('../graphql/utils/requirePartner');

test('requirePartner(null) báo chưa đăng nhập', () => {
  assert.throws(() => requirePartner(null), { message: 'You are not authenticated!' });
});

test('requirePartner chặn tài khoản chỉ xem', () => {
  assert.throws(() => requirePartner({ partner: '' }), /chỉ để xem/);
});

test('requirePartner trả lại chính member', () => {
  const me = { partner: 'female' };
  assert.equal(requirePartner(me), me);
});

test('otherPartner đổi bên', () => {
  assert.equal(otherPartner('male'), 'female');
  assert.equal(otherPartner('female'), 'male');
});
