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

const { summarizeAnswerDays } = require('../graphql/utils/dailyQuestion');

test('summarizeAnswerDays: rỗng', () => {
  assert.deepEqual(summarizeAnswerDays([], '2026-12-16'), {
    total_days: 0, both_days: 0, male_days: 0, female_days: 0,
    current_streak: 0, longest_streak: 0, first_date: null,
  });
});

test('summarizeAnswerDays: đếm ngày, chuỗi cả hai cùng trả lời', () => {
  const both = ['male', 'female'];
  const days = [
    { date: '2026-12-01', partners: both },
    { date: '2026-12-02', partners: both },
    { date: '2026-12-03', partners: both },
    { date: '2026-12-05', partners: ['male'] },
    { date: '2026-12-14', partners: both },
    { date: '2026-12-15', partners: both },
  ];
  const s = summarizeAnswerDays(days, '2026-12-16');
  assert.equal(s.total_days, 6);
  assert.equal(s.both_days, 5);
  assert.equal(s.male_days, 6);
  assert.equal(s.female_days, 5);
  assert.equal(s.longest_streak, 3);
  // hôm nay chưa ai trả lời: chuỗi vẫn tính tới hôm qua
  assert.equal(s.current_streak, 2);
  assert.equal(s.first_date, '2026-12-01');
});

test('summarizeAnswerDays: chuỗi đứt nếu hôm qua thiếu', () => {
  const both = ['male', 'female'];
  const s = summarizeAnswerDays(
    [{ date: '2026-12-10', partners: both }, { date: '2026-12-16', partners: both }],
    '2026-12-16'
  );
  assert.equal(s.current_streak, 1);
  const s2 = summarizeAnswerDays([{ date: '2026-12-10', partners: both }], '2026-12-16');
  assert.equal(s2.current_streak, 0);
});

test('summarizeAnswerDays: trả lời bù không tính vào chuỗi nhưng vẫn tính số ngày', () => {
  const both = ['male', 'female'];
  const s = summarizeAnswerDays(
    [
      { date: '2026-12-13', partners: both, ontime: both },
      { date: '2026-12-14', partners: both, ontime: ['female'] },
      { date: '2026-12-15', partners: both, ontime: both },
    ],
    '2026-12-16'
  );
  assert.equal(s.both_days, 3);
  assert.equal(s.male_days, 3);
  assert.equal(s.longest_streak, 1);
  assert.equal(s.current_streak, 1);
});

const { canAnswerLate } = require('../graphql/utils/dailyQuestion');

test('canAnswerLate: chỉ nam, chỉ ngày đã qua, không trước mốc', () => {
  assert.equal(canAnswerLate('male', '2026-12-15', '2026-12-16'), null);
  assert.match(canAnswerLate('female', '2026-12-15', '2026-12-16'), /nam/);
  assert.match(canAnswerLate('', '2026-12-15', '2026-12-16'), /nam/);
  assert.match(canAnswerLate('male', '2026-12-16', '2026-12-16'), /hôm nay/);
  assert.match(canAnswerLate('male', '2026-12-20', '2026-12-16'), /hôm nay/);
  assert.match(canAnswerLate('male', '2025-12-23', '2026-12-16'), /trước/);
  assert.match(canAnswerLate('male', '2026-02-30', '2026-12-16'), /không hợp lệ/);
  assert.match(canAnswerLate('male', 'abc', '2026-12-16'), /không hợp lệ/);
});

test('summarizeAnswerDays: số ngày chỉ tính ngày đã qua, chuỗi vẫn tính hôm nay', () => {
  const both = ['male', 'female'];
  const s = summarizeAnswerDays(
    [{ date: '2026-12-15', partners: both }, { date: '2026-12-16', partners: both }],
    '2026-12-16'
  );
  assert.equal(s.total_days, 1);
  assert.equal(s.both_days, 1);
  assert.equal(s.male_days, 1);
  assert.equal(s.current_streak, 2);
  assert.equal(s.longest_streak, 2);
  const first = summarizeAnswerDays([{ date: '2026-12-16', partners: both }], '2026-12-16');
  assert.equal(first.total_days, 0);
  assert.equal(first.first_date, null);
  assert.equal(first.current_streak, 1);
});
