const test = require('node:test');
const assert = require('node:assert/strict');
const { pinnedQuestion } = require('../graphql/utils/questionOfDay');
const { shapeQuestionForViewer } = require('../graphql/utils/dailyQuestion');

// Kho giả tối thiểu cùng giao diện findOne().lean() / create() của model mongoose,
// có unique theo date như index thật.
function fakeStore() {
  const rows = new Map();
  return {
    rows,
    findOne: (filter) => ({ lean: async () => rows.get(filter.date) || null }),
    create: async (doc) => {
      if (rows.has(doc.date)) throw Object.assign(new Error('dup'), { code: 11000 });
      rows.set(doc.date, { ...doc });
      return doc;
    },
  };
}

const A = [{ q: 'A0' }, { q: 'A1' }, { q: 'A2' }];
const B = [...A, { q: 'B3' }, { q: 'B4' }]; // thêm câu vào cuối → N đổi

test('lần đầu trong ngày: chốt câu tính theo danh sách hiện tại', async () => {
  const store = fakeStore();
  const r = await pinnedQuestion(store, '2025-12-26', A);
  assert.deepEqual(r, { index: 2, q: 'A2' });
  assert.equal(store.rows.get('2025-12-26').q, 'A2');
});

test('thêm câu sau khi đã chốt → câu của ngày đó không đổi', async () => {
  const store = fakeStore();
  const date = '2025-12-28'; // 4 ngày: với A là câu 1, với B là câu 4
  await pinnedQuestion(store, date, A);
  const after = await pinnedQuestion(store, date, B);
  assert.equal(after.q, 'A1');
});

test('ngày chưa chốt sau khi thêm câu → dùng danh sách mới', async () => {
  const store = fakeStore();
  assert.equal((await pinnedQuestion(store, '2025-12-28', B)).q, 'B4');
});

test('hai request cùng chốt một lúc → cả hai nhận câu đã lưu trước', async () => {
  const store = fakeStore();
  store.rows.set('2025-12-28', { date: '2025-12-28', index: 1, q: 'A1' });
  const origFind = store.findOne;
  let first = true;
  // Lần đọc đầu "chưa thấy" (như request song song), create đụng unique → đọc lại.
  store.findOne = (f) => (first ? ((first = false), { lean: async () => null }) : origFind(f));
  assert.equal((await pinnedQuestion(store, '2025-12-28', B)).q, 'A1');
});

test('create: false thì chỉ đọc, không ghi', async () => {
  const store = fakeStore();
  const r = await pinnedQuestion(store, '2025-12-26', A, { create: false });
  assert.equal(r.q, 'A2');
  assert.equal(store.rows.size, 0);
});

test('ngày không hợp lệ → null, không ghi', async () => {
  const store = fakeStore();
  assert.equal(await pinnedQuestion(store, 'abc', A), null);
  assert.equal(store.rows.size, 0);
});

test('shapeQuestionForViewer dùng câu đã chốt khi được truyền vào', () => {
  const v = shapeQuestionForViewer('2025-12-28', [], { partner: 'male' }, 'Câu đã chốt');
  assert.equal(v.question, 'Câu đã chốt');
});
