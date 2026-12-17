const test = require('node:test');
const assert = require('node:assert/strict');
const { shapeGuessForViewer, canGuess, canScore, guessRate, GUESS_SCORES } = require('../graphql/utils/guess');
const { fieldsOf } = require('./_schema');

const male = { partner: 'male' };
const female = { partner: 'female' };

test('chưa trả lời thì không thấy lời người kia đoán về mình', () => {
  const rows = [{ partner: 'male', answer: 'A', guess: 'em sẽ nói B', guess_score: '' }];
  const v = shapeGuessForViewer(rows, female);
  assert.equal(v.partner_guess, null);
  assert.equal(v.partner_guess_score, null);
});

test('đã trả lời thì thấy lời người kia đoán về mình', () => {
  const rows = [
    { partner: 'male', answer: 'A', guess: 'em sẽ nói B', guess_score: 'close' },
    { partner: 'female', answer: 'B', guess: '', guess_score: '' },
  ];
  const v = shapeGuessForViewer(rows, female);
  assert.equal(v.partner_guess, 'em sẽ nói B');
  assert.equal(v.partner_guess_score, 'close');
  assert.equal(v.my_guess, null);
});

test('can_guess chỉ khi mình đã trả lời, người kia chưa, mình chưa đoán', () => {
  assert.equal(shapeGuessForViewer([], male).can_guess, false);
  assert.equal(shapeGuessForViewer([{ partner: 'male', answer: 'A', guess: '' }], male).can_guess, true);
  assert.equal(shapeGuessForViewer([{ partner: 'male', answer: 'A', guess: 'x' }], male).can_guess, false);
  const both = [{ partner: 'male', answer: 'A', guess: '' }, { partner: 'female', answer: 'B', guess: '' }];
  assert.equal(shapeGuessForViewer(both, male).can_guess, false);
  assert.match(canGuess(both, male), /đã trả lời/);
  assert.match(canGuess([], male), /Trả lời/);
  assert.equal(canGuess([{ partner: 'male', answer: 'A', guess: '' }], male), null);
});

test('canScore: cần đủ hai câu trả lời và có lời đoán về mình', () => {
  assert.match(canScore([{ partner: 'male', answer: 'A', guess: 'x' }], female), /cả hai/);
  const noGuess = [{ partner: 'male', answer: 'A', guess: '' }, { partner: 'female', answer: 'B', guess: '' }];
  assert.match(canScore(noGuess, female), /không đoán/);
  const ok = [{ partner: 'male', answer: 'A', guess: 'x' }, { partner: 'female', answer: 'B', guess: '' }];
  assert.equal(canScore(ok, female), null);
});

test('guessRate', () => {
  assert.equal(guessRate({ total: 4, right: 2, close: 1 }), 0.63);
  assert.equal(guessRate({ total: 0, right: 0, close: 0 }), null);
  assert.deepEqual(GUESS_SCORES, ['right', 'close', 'wrong']);
});

test('schema: DailyQuestion có field đoán, có 2 mutation mới', () => {
  for (const f of ['my_guess', 'my_guess_score', 'partner_guess', 'partner_guess_score', 'can_guess']) {
    assert.ok(fieldsOf('DailyQuestion').includes(f), f);
  }
  for (const f of ['guess_total', 'guess_right', 'guess_close']) assert.ok(fieldsOf('DailyAnswersSummary').includes(f), f);
  assert.ok(fieldsOf('Mutation').includes('DailyGuess_submit'));
  assert.ok(fieldsOf('Mutation').includes('DailyGuess_score'));
});
