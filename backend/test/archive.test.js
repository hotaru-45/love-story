const test = require('node:test');
const assert = require('node:assert/strict');
const { filterArchive, collectFileIds } = require('../graphql/utils/archive');
const { fieldsOf } = require('./_schema');

const him = { _id: 'u-male', partner: 'male' };
const her = { _id: 'u-female', partner: 'female' };
const today = '2026-12-17';
const files = new Map([
  ['img1', 'https://res.cloudinary.com/x/image/upload/a.jpg'],
  ['v1', 'https://res.cloudinary.com/x/video/upload/v.webm'],
]);

function raw(over = {}) {
  return {
    settings: { couple_person1: 'Duy', couple_person2: 'Thư', start_date: '2025-12-24', anniversary_password: 'bí mật', secret_code: 'abc' },
    chapters: [
      { _id: 'c1', title: 'Một', image: 'img1', voice: 'v1', place_name: 'Vũng Tàu', lat: 10.3, lng: 107.1 },
      { _id: 'c2', title: 'Đã xoá', is_delete: true },
    ],
    gallery: [],
    chat: [],
    notes: [{ content: 'note', author_partner: 'male' }, { content: 'xoá', is_delete: true }],
    answers: [
      { date: '2026-12-16', partner: 'male', answer: 'hôm qua', question: 'Q' },
      { date: today, partner: 'female', answer: 'hôm nay của em', question: 'Q2' },
    ],
    bucket: [],
    capsules: [
      { _id: 'k1', title: 'Khoá của anh', content: 'A', author_id: 'u-male', author_partner: 'male', open_at: '2026-12-24', voice: 'v1' },
      { _id: 'k2', title: 'Khoá của em', content: 'B', author_id: 'u-female', author_partner: 'female', open_at: '2026-12-24' },
      { _id: 'k3', title: 'Đã mở', content: 'C', author_id: 'u-female', author_partner: 'female', open_at: '2026-12-01' },
    ],
    checkin: { full_days: 3, best_streak: 2 },
    debt: { invitation: { groom: 'Duy' }, items: [{ title: 'một đám cưới', body: 'x', icon: 'church', reply: 'em đáp', reply_name: 'Thảo' }], answer_hash: 'HASH' },
    debt_unlocked_ids: ['u-male'],
    files,
    ...over,
  };
}

test('thư khoá của người kia bị loại, thư khoá của mình và thư đã mở thì giữ', () => {
  const a = filterArchive(raw(), him, today);
  assert.deepEqual(a.capsules.map((c) => c.title), ['Khoá của anh', 'Đã mở']);
  assert.equal(a.capsules[0].voice_url, 'https://res.cloudinary.com/x/video/upload/v.webm');
});

test('sổ nợ chỉ có khi tài khoản đã mở cổng, và không lộ answer_hash', () => {
  const a = filterArchive(raw(), him, today);
  assert.equal(a.debt.items[0].title, 'một đám cưới');
  assert.equal(a.debt.items[0].reply, 'em đáp');
  assert.equal(a.debt.items[0].reply_name, 'Thảo');
  assert.equal(a.debt.answer_hash, undefined);
  assert.equal(filterArchive(raw(), her, today).debt, null);
});

test('bản ghi đã xoá bị loại; ảnh và giọng nói đổi thành URL', () => {
  const a = filterArchive(raw(), him, today);
  assert.deepEqual(a.chapters.map((c) => c.title), ['Một']);
  assert.equal(a.chapters[0].image_url, 'https://res.cloudinary.com/x/image/upload/a.jpg');
  assert.equal(a.chapters[0].voice_url, 'https://res.cloudinary.com/x/video/upload/v.webm');
  assert.equal(a.notes.length, 1);
});

test('không xuất câu trả lời của hôm nay (người kia có thể chưa được xem) và không lộ mật khẩu', () => {
  const a = filterArchive(raw(), him, today);
  assert.deepEqual(a.answers.map((d) => d.date), ['2026-12-16']);
  assert.equal(a.settings.anniversary_password, undefined);
  assert.equal(a.settings.secret_code, undefined);
});

test('collectFileIds gom mọi id file cần đổi URL', () => {
  const ids = collectFileIds(raw());
  assert.ok(ids.includes('img1'));
  assert.ok(ids.includes('v1'));
});

test('schema có Archive_data', () => {
  assert.ok(fieldsOf('Query').includes('Archive_data'));
});

test('chương bí mật đang khoá không vào bản lưu trữ', () => {
  const chapters = [
    { _id: 'c1', title: 'Một' },
    { _id: 'c9', title: 'Bí mật', content: 'bất ngờ', hidden_thought: 'x', locked: true },
  ];
  const a = filterArchive(raw({ chapters }), him, today);
  assert.deepEqual(a.chapters.map((c) => c.title), ['Một']);
});
