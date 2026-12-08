const QUESTIONS = require('../../data/dailyQuestions');
const { fromKey } = require('./coupleDate');

const EPOCH = '2025-12-24';
const ANSWER_MAX = 500;

// Câu hỏi của một ngày: tất định theo số ngày kể từ EPOCH → cả hai luôn thấy cùng một câu.
// Ngày không hợp lệ → null.
function questionFor(dateKey) {
  const n = QUESTIONS.length;
  if (!fromKey(String(dateKey)).isValid) return null;
  const days = Math.round(fromKey(dateKey).diff(fromKey(EPOCH), 'days').days);
  const index = ((days % n) + n) % n;
  return { index, q: QUESTIONS[index].q };
}

// Server quyết định: chưa tự trả lời thì KHÔNG nhận câu trả lời của người kia.
function shapeQuestionForViewer(date, rows, me) {
  const mine = rows.find((r) => r.partner === me.partner);
  const theirs = rows.find((r) => r.partner && r.partner !== me.partner);
  const myAnswer = mine?.answer || null;
  return {
    date,
    question: questionFor(date)?.q ?? null,
    my_answer: myAnswer,
    partner_answered: Boolean(theirs?.answer),
    partner_answer: myAnswer ? theirs?.answer || null : null,
  };
}

function cleanAnswer(text) {
  const t = String(text ?? '').trim();
  if (!t) throw new Error('Câu trả lời không được để trống');
  if (t.length > ANSWER_MAX) throw new Error(`Câu trả lời tối đa ${ANSWER_MAX} ký tự`);
  return t;
}

module.exports = { questionFor, shapeQuestionForViewer, cleanAnswer, EPOCH, ANSWER_MAX };
