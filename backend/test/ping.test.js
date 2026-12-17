const test = require('node:test');
const assert = require('node:assert/strict');
const { checkPingLimit, summarizePings, pingCopy, PING_KINDS } = require('../graphql/utils/ping');
const { fieldsOf } = require('./_schema');

const now = new Date('2026-12-17T10:00:00Z');
const ago = (s) => new Date(now.getTime() - s * 1000);

test('checkPingLimit: lần đầu trong ngày được gửi', () => {
  assert.equal(checkPingLimit(null, 0, now), null);
});

test('checkPingLimit: chưa đủ 30 giây thì chặn', () => {
  assert.match(checkPingLimit(ago(10), 1, now), /Từ từ/);
});

test('checkPingLimit: đủ 30 giây và dưới 20 lượt thì cho', () => {
  assert.equal(checkPingLimit(ago(31), 19, now), null);
});

test('checkPingLimit: 20 lượt trong ngày thì chặn', () => {
  assert.match(checkPingLimit(ago(3600), 20, now), /20/);
});

test('summarizePings đủ 4 loại theo thứ tự', () => {
  assert.deepEqual(summarizePings([{ kind: 'hug' }, { kind: 'hug' }, { kind: 'kiss' }]), [
    { kind: 'hug', count: 2 },
    { kind: 'kiss', count: 1 },
    { kind: 'miss', count: 0 },
    { kind: 'goodnight', count: 0 },
  ]);
  assert.deepEqual(PING_KINDS, ['hug', 'kiss', 'miss', 'goodnight']);
});

test('pingCopy có tên người gửi, loại lạ thì lỗi', () => {
  for (const k of PING_KINDS) assert.match(pingCopy(k, 'Duy').body, /Duy/);
  assert.throws(() => pingCopy('slap', 'Duy'), /không hợp lệ/);
});

test('schema có Ping_send / Ping_status / Ping_mark_seen', () => {
  assert.ok(fieldsOf('Mutation').includes('Ping_send'));
  assert.ok(fieldsOf('Mutation').includes('Ping_mark_seen'));
  assert.ok(fieldsOf('Query').includes('Ping_status'));
});
