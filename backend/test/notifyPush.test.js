const test = require('node:test');
const assert = require('node:assert/strict');
const { sendPushTo } = require('../services/push');

function stubModel(subs) {
  const deleted = [];
  return {
    deleted,
    model: {
      find: () => ({ lean: async () => subs }),
      deleteOne: async (filter) => {
        deleted.push(filter.endpoint);
        return { deletedCount: 1 };
      },
    },
  };
}

test('sendPushTo đếm lần gửi thành công và xoá subscription hết hạn (410)', async () => {
  const subs = [
    { endpoint: 'https://push/ok', keys: { p256dh: 'a', auth: 'b' } },
    { endpoint: 'https://push/gone', keys: { p256dh: 'c', auth: 'd' } },
  ];
  const { model, deleted } = stubModel(subs);
  const sent = [];
  const sender = async (sub, body) => {
    if (sub.endpoint.endsWith('gone')) throw Object.assign(new Error('Gone'), { statusCode: 410 });
    sent.push(JSON.parse(body));
  };
  const n = await sendPushTo('t', 'male', { title: 'Hi', url: 'u' }, { sender, model });
  assert.equal(n, 1);
  assert.deepEqual(deleted, ['https://push/gone']);
  assert.equal(sent[0].title, 'Hi');
});

test('lỗi khác 404/410 không xoá subscription', async () => {
  const { model, deleted } = stubModel([{ endpoint: 'https://push/x', keys: {} }]);
  const sender = async () => {
    throw Object.assign(new Error('boom'), { statusCode: 500 });
  };
  assert.equal(await sendPushTo('t', 'female', { title: 'x' }, { sender, model }), 0);
  assert.deepEqual(deleted, []);
});
