const test = require('node:test');
const assert = require('node:assert/strict');
const { questionFor, shapeQuestionForViewer, cleanAnswer } = require('../graphql/utils/dailyQuestion');
const QUESTIONS = require('../data/dailyQuestions');

test('questionFor tất định, tính từ 24/12/2025', () => {
  assert.equal(questionFor('2025-12-24').index, 0);
  assert.equal(questionFor('2025-12-25').index, 1);
  assert.deepEqual(questionFor('2026-12-08'), questionFor('2026-12-08'));
  assert.equal(questionFor('2025-12-24').q, QUESTIONS[0].q);
});

test('questionFor không âm với ngày trước mốc', () => {
  const r = questionFor('2025-12-23');
  assert.equal(r.index, QUESTIONS.length - 1);
});

test('chưa trả lời thì không thấy câu của người kia', () => {
  const v = shapeQuestionForViewer('d', [{ partner: 'male', answer: 'A' }], { partner: 'female' });
  assert.equal(v.my_answer, null);
  assert.equal(v.partner_answered, true);
  assert.equal(v.partner_answer, null);
});

test('đã trả lời thì thấy câu của người kia', () => {
  const v = shapeQuestionForViewer(
    'd',
    [
      { partner: 'male', answer: 'A' },
      { partner: 'female', answer: 'B' },
    ],
    { partner: 'female' }
  );
  assert.equal(v.my_answer, 'B');
  assert.equal(v.partner_answer, 'A');
});

test('cleanAnswer', () => {
  assert.throws(() => cleanAnswer('x'.repeat(501)), /500/);
  assert.throws(() => cleanAnswer('   '), /trống/);
  assert.equal(cleanAnswer('  hi  '), 'hi');
});

test('ngân hàng ≥150 câu, không trùng, topic hợp lệ', () => {
  assert.ok(QUESTIONS.length >= 150);
  assert.equal(new Set(QUESTIONS.map((x) => x.q)).size, QUESTIONS.length);
  for (const x of QUESTIONS) assert.ok(['memory', 'dream', 'know', 'fun', 'deep'].includes(x.topic), x.q);
});
