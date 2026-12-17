const test = require('node:test');
const assert = require('node:assert/strict');
const { planViewerPassword } = require('../seed/viewerAccount');
const { hashPassword, verifyPassword } = require('../graphql/utils/passwordHash');

const pepper = 'pepper-x';

test('chưa có tài khoản và có VIEWER_PASSWORD → tạo với hash của mật khẩu đó', async () => {
  const plan = await planViewerPassword(null, 'mat-khau-moi', pepper);
  assert.equal(plan.action, 'create');
  assert.equal(await verifyPassword('mat-khau-moi', plan.hash, pepper), true);
});

test('chưa có tài khoản và thiếu VIEWER_PASSWORD → bỏ qua', async () => {
  assert.equal((await planViewerPassword(null, '', pepper)).action, 'skip');
});

test('tài khoản cũ còn mật khẩu khác VIEWER_PASSWORD → đổi sang mật khẩu mới', async () => {
  const existing = { password: await hashPassword('123456', pepper) };
  const plan = await planViewerPassword(existing, 'mat-khau-moi', pepper);
  assert.equal(plan.action, 'update');
  assert.equal(await verifyPassword('mat-khau-moi', plan.hash, pepper), true);
});

test('tài khoản cũ đã đúng VIEWER_PASSWORD → giữ nguyên', async () => {
  const existing = { password: await hashPassword('mat-khau-moi', pepper) };
  assert.equal((await planViewerPassword(existing, 'mat-khau-moi', pepper)).action, 'keep');
});

test('thiếu VIEWER_PASSWORD nhưng tài khoản cũ vẫn dùng 123456 công khai → giữ nhưng báo cần đổi', async () => {
  const existing = { password: await hashPassword('123456', pepper) };
  const plan = await planViewerPassword(existing, undefined, pepper);
  assert.equal(plan.action, 'keep');
  assert.equal(plan.weak, true);
});
