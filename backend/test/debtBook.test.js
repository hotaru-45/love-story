const test = require('node:test');
const assert = require('node:assert/strict');
const {
  normalizeAnswer,
  hashAnswer,
  checkAnswer,
  cleanDebtTitle,
  cleanDebtBody,
  cleanIcon,
  cleanQuestion,
  cleanInvitation,
  defaultInvitation,
  defaultAnswerFromStartDate,
  DEFAULT_DEBTS,
  DEBT_ICONS,
  shapeDebtItem,
  createAttemptLimiter,
} = require('../graphql/utils/debtBook');

test('normalizeAnswer bỏ dấu, khoảng trắng, ký tự phân cách', () => {
  assert.equal(normalizeAnswer('24/12/2025'), '24122025');
  assert.equal(normalizeAnswer('24 12 2025'), '24122025');
  assert.equal(normalizeAnswer('24-12-2025'), '24122025');
  assert.equal(normalizeAnswer('Đà Lạt '), 'dalat');
  assert.equal(normalizeAnswer('  Quán Cà Phê  Mây! '), 'quancaphemay');
  assert.equal(normalizeAnswer(null), '');
});

test('hashAnswer + checkAnswer', () => {
  const h = hashAnswer('24/12/2025', 't');
  assert.equal(checkAnswer('24-12-2025', h, 't'), true);
  assert.equal(checkAnswer('25/12/2025', h, 't'), false);
  assert.equal(checkAnswer('24/12/2025', h, 'other'), false);
  assert.equal(checkAnswer('', hashAnswer('', 't'), 't'), false);
  assert.equal(checkAnswer('///', h, 't'), false);
  assert.equal(checkAnswer('24/12/2025', '', 't'), false);
});

test('cleanDebtTitle / cleanDebtBody / cleanQuestion', () => {
  assert.throws(() => cleanDebtTitle('  '), /trống/);
  assert.throws(() => cleanDebtTitle('x'.repeat(81)), /80/);
  assert.equal(cleanDebtTitle('  một đám cưới '), 'một đám cưới');
  assert.equal(cleanDebtBody(undefined), '');
  assert.throws(() => cleanDebtBody('x'.repeat(1201)), /1200/);
  assert.throws(() => cleanQuestion(''), /trống/);
  assert.throws(() => cleanQuestion('x'.repeat(161)), /160/);
});

test('cleanIcon', () => {
  assert.equal(cleanIcon('ring'), 'ring');
  assert.equal(cleanIcon('xx'), 'other');
  assert.equal(cleanIcon(undefined), 'other');
  assert.deepEqual(DEBT_ICONS, ['church', 'ring', 'invitation', 'dress', 'suit', 'photo', 'home', 'honeymoon', 'baby', 'aging', 'promise', 'other']);
});

test('cleanInvitation chỉ giữ key hợp lệ, trim, chặn độ dài', () => {
  assert.deepEqual(cleanInvitation({ groom: ' A ', hack: 1 }), { groom: 'A' });
  assert.deepEqual(cleanInvitation({ place_text: '' }), { place_text: '' });
  assert.deepEqual(cleanInvitation({ bride: null }), {});
  assert.throws(() => cleanInvitation({ groom: 'x'.repeat(121) }), /120/);
  assert.throws(() => cleanInvitation({ verse: 'x'.repeat(301) }), /300/);
});

test('defaultInvitation lấy tên cặp đôi', () => {
  const inv = defaultInvitation({ couple_person1: 'Duy', couple_person2: 'Thảo' });
  assert.equal(inv.groom, 'Duy');
  assert.equal(inv.bride, 'Thảo');
  assert.equal(inv.date_text, 'Một ngày không có trên lịch');
  // em đã gặp bố mẹ anh; anh chưa gặp bố mẹ em
  assert.match(inv.groom_family, /thương em/);
  assert.match(inv.bride_family, /chưa một lần được gặp/);
  assert.equal(defaultInvitation(null).groom, 'Anh');
});

test('defaultAnswerFromStartDate', () => {
  assert.equal(defaultAnswerFromStartDate('2025-12-24T00:00:00'), '24/12/2025');
  assert.equal(defaultAnswerFromStartDate('2025-12-24'), '24/12/2025');
  assert.equal(defaultAnswerFromStartDate(''), '');
});

test('DEFAULT_DEBTS có 11 món hợp lệ, có món ra mắt bố mẹ em', () => {
  assert.equal(DEFAULT_DEBTS.length, 11);
  assert.ok(DEFAULT_DEBTS.some((d) => d.icon === 'suit' && /bố mẹ em/.test(d.title)));
  for (const d of DEFAULT_DEBTS) {
    assert.equal(cleanDebtTitle(d.title), d.title);
    assert.equal(cleanDebtBody(d.body), d.body);
    assert.ok(DEBT_ICONS.includes(d.icon));
  }
});

test('shapeDebtItem', () => {
  const doc = { _id: 'x1', title: 't', body: 'b', icon: 'ring', author_id: 'u1', author_partner: 'male', author_name: 'Duy', sort_order: 2, created_at: new Date('2026-12-10T00:00:00Z') };
  const mine = shapeDebtItem(doc, { _id: 'u1' });
  assert.equal(mine.is_mine, true);
  assert.equal(mine._id, 'x1');
  assert.equal(mine.created_at, '2026-12-10T00:00:00.000Z');
  assert.equal(shapeDebtItem(doc, { _id: 'u2' }).is_mine, false);
  assert.equal(shapeDebtItem(doc, null).is_mine, false);
  assert.deepEqual([mine.reply, mine.reply_name, mine.reply_at], ['', '', '']);
  const answered = shapeDebtItem({ ...doc, reply: 'r\nr2', reply_name: 'Thảo', reply_at: new Date('2026-12-24T01:00:00Z') }, null);
  assert.deepEqual([answered.reply, answered.reply_name, answered.reply_at], ['r\nr2', 'Thảo', '2026-12-24T01:00:00.000Z']);
});

test('createAttemptLimiter: 5 lần sai khoá 10 phút', () => {
  let t = 0;
  const lim = createAttemptLimiter({ now: () => t });
  for (let i = 0; i < 4; i++) lim.fail('u');
  assert.equal(lim.check('u').locked, false);
  assert.equal(lim.check('u').left, 1);
  lim.fail('u');
  assert.equal(lim.check('u').locked, true);
  assert.equal(lim.check('u').retryInMin, 10);
  assert.equal(lim.check('v').locked, false);
  t = 10 * 60 * 1000;
  assert.equal(lim.check('u').locked, false);
  assert.equal(lim.check('u').left, 5);
  lim.fail('u');
  lim.reset('u');
  assert.equal(lim.check('u').left, 5);
});

test('effectiveAnswerHash: sổ chưa có đáp án thì lấy start_date hiện tại của settings', () => {
  const { effectiveAnswerHash } = require('../graphql/utils/debtBook');
  const stored = hashAnswer('01/02/2026', 't');
  assert.equal(effectiveAnswerHash({ answer_hash: stored }, { start_date: '2025-12-24' }, 't'), stored);
  assert.equal(effectiveAnswerHash({ answer_hash: '' }, { start_date: '2025-12-24T00:00:00' }, 't'), hashAnswer('24/12/2025', 't'));
  assert.equal(effectiveAnswerHash({ answer_hash: '' }, { start_date: '' }, 't'), '');
  assert.equal(effectiveAnswerHash({}, null, 't'), '');
});

test('canWriteDebt: chỉ tài khoản nam được viết vào sổ', () => {
  const { canWriteDebt } = require('../graphql/utils/debtBook');
  assert.equal(canWriteDebt({ partner: 'male' }), true);
  assert.equal(canWriteDebt({ partner: 'female' }), false);
  assert.equal(canWriteDebt({ partner: '' }), false);
  assert.equal(canWriteDebt(null), false);
});

test('canReplyDebt: chỉ tài khoản nữ được viết lời đáp', () => {
  const { canReplyDebt } = require('../graphql/utils/debtBook');
  assert.equal(canReplyDebt({ partner: 'female' }), true);
  assert.equal(canReplyDebt({ partner: 'male' }), false);
  assert.equal(canReplyDebt({ partner: '' }), false);
  assert.equal(canReplyDebt(null), false);
});

test('cleanReply: trim, giữ xuống dòng, cho phép rỗng, tối đa 1200', () => {
  const { cleanReply } = require('../graphql/utils/debtBook');
  assert.equal(cleanReply('  a\nb '), 'a\nb');
  assert.equal(cleanReply('  '), '');
  assert.throws(() => cleanReply('x'.repeat(1201)), /1200/);
});

test('splitLegacyBody: tách lời đáp viết nối sau lời gốc, không đoán khi lời gốc đã sửa', () => {
  const { splitLegacyBody } = require('../graphql/utils/debtBook');
  for (const { body } of DEFAULT_DEBTS) {
    assert.deepEqual(splitLegacyBody(`${body}\nEm nợ anh.\nĐoạn hai`), { body, reply: 'Em nợ anh.\nĐoạn hai' });
    assert.equal(splitLegacyBody(body), null);
    assert.equal(splitLegacyBody(`${body}\n  `), null);
    assert.equal(splitLegacyBody(`${body} thêm chữ\nEm`), null);
  }
  assert.equal(splitLegacyBody('Lời khác\nEm nợ anh'), null);
  assert.equal(splitLegacyBody(''), null);
});

test('canEditReply + replyUpdate: cả hai sửa, xoá được; giữ chữ ký của em và bản cũ', () => {
  const { canEditReply, replyUpdate } = require('../graphql/utils/debtBook');
  const him = { _id: 'm', partner: 'male', full_name: 'Duy' };
  const her = { _id: 'f', partner: 'female', full_name: 'Thảo' };
  const now = new Date('2026-12-29T00:00:00Z');
  assert.equal(canEditReply(him, { reply: 'a' }), true);
  assert.equal(canEditReply(him, { reply: '' }), false);
  assert.equal(canEditReply(her, {}), true);
  assert.equal(canEditReply({ partner: '' }, { reply: 'a' }), false);
  assert.deepEqual(replyUpdate({ reply: 'a' }, 'b', him, now), { $set: { reply: 'b' }, $push: { reply_history: { reply: 'a', by: 'm', at: now } } });
  assert.deepEqual(replyUpdate({}, 'b', her, now), { $set: { reply: 'b', reply_name: 'Thảo', reply_at: now } });
  assert.deepEqual(replyUpdate({ reply: 'a' }, '', her, now), { $set: { reply: '', reply_name: '', reply_at: null }, $push: { reply_history: { reply: 'a', by: 'f', at: now } } });
  assert.equal(replyUpdate({ reply: 'a' }, 'a', him, now), null);
});
