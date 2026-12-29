const test = require('node:test');
const assert = require('node:assert/strict');
const { encrypt, decrypt } = require('../utils/backupCrypto');
const { collectFiles, dataDue, runBackup } = require('../services/backup');

const PASS = 'cụm mật khẩu đủ dài';

test('mã hoá rồi mở lại ra đúng dữ liệu, file không lộ chữ gốc', () => {
  const file = encrypt(Buffer.from('chuyện của hai đứa'), PASS);
  assert.equal(file.includes('chuyện'), false);
  assert.equal(decrypt(file, PASS).toString(), 'chuyện của hai đứa');
});

test('sai cụm mật khẩu, file bị sửa hoặc file lạ đều báo lỗi', () => {
  const file = encrypt(Buffer.from('x'), PASS);
  assert.throws(() => decrypt(file, 'cụm khác hẳn'), /Sai cụm mật khẩu/);
  const broken = Buffer.from(file);
  broken[broken.length - 1] ^= 1;
  assert.throws(() => decrypt(broken, PASS), /đã hỏng/);
  assert.throws(() => decrypt(Buffer.from('hello'), PASS), /Không phải/);
});

test('bản dữ liệu gửi lần đầu rồi mỗi 7 ngày, kể cả qua tháng/năm', () => {
  assert.equal(dataDue('', '2026-12-29'), true);
  assert.equal(dataDue('2026-12-29', '2027-01-04'), false);
  assert.equal(dataDue('2026-12-29', '2027-01-05'), true);
});

test('gom ảnh tới khi đầy mail; ảnh lỗi không chặn ảnh sau', async () => {
  const f = (id) => ({ _id: id, FILE: `https://x.test/${id}.jpg` });
  const download = async (url) => {
    if (url.includes('hong')) throw new Error('HTTP 404');
    return Buffer.alloc(40);
  };
  const r = await collectFiles([f('a'), f('hong'), f('b'), f('c'), f('d')], 100, PASS, download);
  assert.deepEqual(r.done, ['a', 'b']);
  assert.deepEqual(r.failed, ['hong']);
  assert.equal(r.left, 2);
  assert.equal(r.attachments[0].filename, 'a.jpg.lsbak');
});

test('một file to hơn hạn mức vẫn được gửi một mình', async () => {
  const r = await collectFiles([{ _id: 'a', FILE: 'https://x.test/a.png' }], 10, PASS, async () => Buffer.alloc(40));
  assert.deepEqual(r.done, ['a']);
});

test('thiếu cụm mật khẩu / quá ngắn / thiếu mail / chạy thử → bỏ qua, không chạm DB', async () => {
  const deps = { db: () => assert.fail('không được chạm DB'), passphrase: PASS, to: 'x' };
  const ctx = { tenant: 't', today: '2026-12-29' };
  assert.ok((await runBackup({ ...ctx, test: true }, deps)).skipped);
  assert.ok((await runBackup(ctx, { ...deps, passphrase: '' })).skipped);
  assert.ok((await runBackup(ctx, { ...deps, passphrase: 'ngan' })).skipped);
  assert.ok((await runBackup(ctx, { ...deps, to: '' })).skipped);
});
