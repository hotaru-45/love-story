// Đoán câu trả lời của người kia (câu hỏi hôm nay). Server quyết định ai thấy gì:
// lời người kia đoán về mình chỉ lộ ra khi mình đã trả lời (giống partner_answer).
const GUESS_SCORES = ['right', 'close', 'wrong'];

const split = (rows, me) => ({
  mine: rows.find((r) => r.partner === me.partner),
  theirs: rows.find((r) => r.partner && r.partner !== me.partner),
});

// Lý do không được đoán, hoặc null khi được.
function canGuess(rows, me) {
  const { mine, theirs } = split(rows, me);
  if (!mine?.answer) return 'Trả lời câu hỏi trước rồi mới đoán nhé';
  if (theirs?.answer) return 'Người ấy đã trả lời rồi, không đoán được nữa';
  if (mine.guess) return 'Bạn đã đoán rồi';
  return null;
}

// Người bị đoán (me) chấm lời người kia đoán về mình.
function canScore(rows, me) {
  const { mine, theirs } = split(rows, me);
  if (!mine?.answer || !theirs?.answer) return 'Chấm được khi cả hai đã trả lời';
  if (!theirs.guess) return 'Hôm nay người ấy không đoán';
  return null;
}

function shapeGuessForViewer(rows, me) {
  const { mine, theirs } = split(rows, me);
  const iAnswered = Boolean(mine?.answer);
  return {
    my_guess: mine?.guess || null,
    my_guess_score: mine?.guess ? mine.guess_score || null : null,
    partner_guess: iAnswered ? theirs?.guess || null : null,
    partner_guess_score: iAnswered && theirs?.guess ? theirs.guess_score || null : null,
    can_guess: canGuess(rows, me) === null,
  };
}

// Tỉ lệ hiểu nhau: đúng = 1, gần đúng = 0.5. Chưa có lượt chấm → null.
function guessRate({ total, right, close }) {
  if (!total) return null;
  return Math.round(((right + 0.5 * close) / total) * 100) / 100;
}

module.exports = { GUESS_SCORES, canGuess, canScore, shapeGuessForViewer, guessRate };
