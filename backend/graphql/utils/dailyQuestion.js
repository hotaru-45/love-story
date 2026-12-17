const QUESTIONS = require('../../data/dailyQuestions');
const { fromKey } = require('./coupleDate');

const EPOCH = '2025-12-24';
const ANSWER_MAX = 500;

// Câu hỏi của một ngày: tất định theo số ngày kể từ EPOCH → cả hai luôn thấy cùng một câu.
// Ngày không hợp lệ → null.
// list: mặc định là ngân hàng câu hỏi; truyền vào để test / chốt câu theo ngày.
function questionFor(dateKey, list = QUESTIONS) {
  const n = list.length;
  if (!fromKey(String(dateKey)).isValid) return null;
  const days = Math.round(fromKey(dateKey).diff(fromKey(EPOCH), 'days').days);
  const index = ((days % n) + n) % n;
  return { index, q: list[index].q };
}

// Server quyết định: chưa tự trả lời thì KHÔNG nhận câu trả lời của người kia.
// question: câu đã chốt của ngày (nếu có), thiếu thì tính theo danh sách hiện tại.
function shapeQuestionForViewer(date, rows, me, question) {
  const mine = rows.find((r) => r.partner === me.partner);
  const theirs = rows.find((r) => r.partner && r.partner !== me.partner);
  const myAnswer = mine?.answer || null;
  return {
    date,
    question: question ?? questionFor(date)?.q ?? null,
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

// Thống kê sổ câu trả lời. `days`: [{ date, partners: ['male'|'female'] }] (mỗi ngày một dòng).
// "Chuỗi" = số ngày liên tiếp CẢ HAI cùng trả lời. Chuỗi hiện tại kết thúc hôm nay,
// hoặc hôm qua nếu hôm nay cả hai chưa trả lời xong (chưa hết ngày thì chưa tính là đứt).
function summarizeAnswerDays(days, today) {
  const sorted = [...days].sort((a, b) => (a.date < b.date ? -1 : 1));
  const has = (d, p) => d.partners.includes(p);
  const isBoth = (d) => has(d, 'male') && has(d, 'female');
  // Chuỗi chỉ tính những câu trả lời ĐÚNG NGÀY; câu trả lời bù không nối chuỗi.
  const onTime = (d) => d.ontime ?? d.partners;
  const isBothOnTime = (d) => onTime(d).includes('male') && onTime(d).includes('female');
  const prevKey = (key) => fromKey(key).minus({ days: 1 }).toFormat('yyyy-MM-dd');

  let longest = 0;
  let run = 0;
  let last = null;
  for (const d of sorted) {
    if (!isBothOnTime(d)) {
      run = 0;
      last = null;
      continue;
    }
    run = last && prevKey(d.date) === last ? run + 1 : 1;
    last = d.date;
    longest = Math.max(longest, run);
  }

  const streakDates = new Set(sorted.filter(isBothOnTime).map((d) => d.date));
  let cursor = streakDates.has(today) ? today : prevKey(today);
  let current = 0;
  while (streakDates.has(cursor)) {
    current += 1;
    cursor = prevKey(cursor);
  }

  // Số ngày chỉ đếm những ngày ĐÃ QUA, khớp với những ngày sổ liệt kê
  // (hôm nay chưa vào sổ); chuỗi thì tính cả hôm nay.
  const past = sorted.filter((d) => d.date < today);
  return {
    total_days: past.length,
    both_days: past.filter(isBoth).length,
    male_days: past.filter((d) => has(d, 'male')).length,
    female_days: past.filter((d) => has(d, 'female')).length,
    current_streak: current,
    longest_streak: longest,
    first_date: past[0]?.date ?? null,
  };
}

// Trả lời bù một ngày đã qua: chỉ tài khoản nam, từ ngày đầu tiên của sổ tới hôm qua.
// Trả về lý do từ chối, hoặc null nếu được phép.
function canAnswerLate(partner, dateKey, today) {
  if (partner !== 'male') return 'Chỉ tài khoản nam được trả lời bù';
  const key = String(dateKey ?? '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || !fromKey(key).isValid) return 'Ngày không hợp lệ';
  if (key >= today) return 'Câu của hôm nay thì trả lời ngay ở trang chính';
  if (key < EPOCH) return 'Ngày này còn trước ngày bắt đầu sổ';
  return null;
}

module.exports = { questionFor, shapeQuestionForViewer, cleanAnswer, summarizeAnswerDays, canAnswerLate, EPOCH, ANSWER_MAX };
