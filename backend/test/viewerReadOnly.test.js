// Tài khoản xem (partner rỗng) gọi MỌI mutation của cặp đôi đều phải bị chặn và
// không chạm DB. Mutation mới quên gắn guard sẽ làm test này đỏ.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const jws = require('jws');

const WRITES = /^(save|insert|update|replace|delete|bulkWrite|create|findByIdAnd|findOneAnd)/;
const writes = [];

function fakeModel(name) {
  const doc = { Users: { _id: 'u1', username: 'love', partner: '' }, Companies: { id_tenant: 't' } }[name] ?? null;
  const chain = new Proxy(function () {}, {
    get: (_, key) => {
      if (key === 'then') return undefined;
      if (key === 'lean') return async () => doc;
      return () => {
        if (WRITES.test(String(key))) writes.push(`${name}.${String(key)}`);
        return chain;
      };
    },
    construct: () => ({ save: async () => writes.push(`${name}.save`), toObject: () => ({}) }),
  });
  return () => chain;
}
const modelsPath = require.resolve('../models');
require.cache[modelsPath] = {
  id: modelsPath, filename: modelsPath, loaded: true,
  exports: new Proxy({}, { get: (_, name) => fakeModel(name) }),
};

const { SECRET } = require('../constants');
const iat = Math.floor(Date.now() / 1000);
const token = jws.sign({ header: { alg: 'HS256' }, payload: { sub: 'u1', iat }, secret: `${SECRET.SECRET_TOKEN}t` });
const context = { token, tenant: 't', payload: { sub: 'u1', iat, data: { _id: 'u1' } } };

const DIR = path.join(__dirname, '../graphql/schema');
// Master dùng token riêng (authentication_master), không thuộc tài khoản xem.
const MASTER = new Set(['Companies.js', 'UserMasters.js']);
// Không sửa nội dung: đăng xuất, mở/khoá cổng sổ nợ để đọc, và mark_seen (tự bỏ
// qua khi không có partner).
const READ_ONLY_OK = new Set(['Logout', 'Debt_unlock', 'Debt_lock', 'Ping_mark_seen']);

for (const file of fs.readdirSync(DIR).filter((f) => f.endsWith('.js') && !MASTER.has(f))) {
  const { Mutation = {} } = require(path.join(DIR, file));
  for (const [name, resolve] of Object.entries(Mutation)) {
    if (READ_ONLY_OK.has(name)) continue;
    test(`${name}: tài khoản xem bị chặn`, async () => {
      writes.length = 0;
      await assert.rejects(async () => resolve({}, { _id: 'x' }, context, {}), /chỉ để xem/);
      assert.deepEqual(writes, []);
    });
  }
}
