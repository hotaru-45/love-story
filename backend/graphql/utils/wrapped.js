// "Một năm của mình": tổng kết thuần từ dữ liệu thô (resolver chỉ gom dữ liệu).
const { DateTime } = require('luxon');
const { fromKey } = require('./coupleDate');
const { groupDays } = require('./moods');
const { guessRate } = require('./guess');

const ZONE = 'Asia/Ho_Chi_Minh';
const monthOfDate = (d) => (d ? DateTime.fromJSDate(new Date(d)).setZone(ZONE).toFormat('yyyy-MM') : null);

// Tháng của một chương: ngày kỷ niệm dạng dd/MM/yyyy, không đọc được thì ngày tạo.
function chapterMonth(ch) {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(ch?.date || '').trim());
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}`;
  return ch?.created_at ? monthOfDate(ch.created_at) : null;
}

function countBy(items, key) {
  const map = new Map();
  for (const it of items) {
    const k = key(it);
    if (k) map.set(k, (map.get(k) || 0) + 1);
  }
  return map;
}

function bestStreak(fullKeys) {
  let best = 0;
  let run = 0;
  let prev = null;
  for (const key of fullKeys) {
    const dt = fromKey(key);
    run = prev && dt.diff(prev, 'days').days === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = dt;
  }
  return best;
}

function moodCounts(days, partner) {
  const map = countBy(days, (d) => d[`${partner}_mood`] || null);
  return [...map.entries()].map(([mood, count]) => ({ mood, count })).sort((a, b) => b.count - a.count || (a.mood < b.mood ? -1 : 1));
}

function answersByDay(answers) {
  const byDate = new Map();
  for (const a of answers) {
    const d = byDate.get(a.date) || { date: a.date, question: '', male: null, female: null };
    d[a.partner] = a.answer || null;
    d.question = d.question || a.question || '';
    byDate.set(a.date, d);
  }
  return [...byDate.values()];
}

function buildWrapped(raw, today) {
  const s = raw.settings || {};
  const start = String(s.start_date || '').slice(0, 10);
  const startDt = start ? fromKey(start) : null;
  const days_together = startDt?.isValid ? Math.max(0, Math.round(fromKey(today).diff(startDt, 'days').days)) : 0;

  const days = groupDays(raw.checkins || []);
  const fullKeys = days.filter((d) => d.male && d.female).map((d) => d.date);

  const answerDays = answersByDay(raw.answers || []);
  const bothDays = answerDays.filter((d) => d.male && d.female);
  const fav = bothDays.reduce((best, d) => {
    const len = d.male.length + d.female.length;
    return !best || len > best.len || (len === best.len && d.date < best.d.date) ? { d, len } : best;
  }, null);

  const scored = (raw.answers || []).filter((a) => a.guess && ['right', 'close', 'wrong'].includes(a.guess_score));
  const notes = raw.notes || [];
  const chapters = raw.chapters || [];
  const bucket = raw.bucket || [];

  const months = new Map();
  const add = (m) => m && months.set(m, (months.get(m) || 0) + 1);
  chapters.forEach((c) => add(chapterMonth(c)));
  notes.forEach((n) => add(monthOfDate(n.created_at)));
  bucket.filter((b) => b.done && b.done_at).forEach((b) => add(String(b.done_at).slice(0, 7)));
  const top = [...months.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0];

  return {
    male_name: s.couple_person1 || 'Anh',
    female_name: s.couple_person2 || 'Em',
    start_date: start || null,
    today,
    days_together,
    checkin_full_days: fullKeys.length,
    checkin_best_streak: bestStreak(fullKeys),
    moods_male: moodCounts(days, 'male'),
    moods_female: moodCounts(days, 'female'),
    answers_both_days: bothDays.length,
    answers_total: (raw.answers || []).filter((a) => a.answer).length,
    favorite_answer: fav
      ? { date: fav.d.date, question: fav.d.question, male_answer: fav.d.male, female_answer: fav.d.female }
      : null,
    notes_count: notes.length,
    notes_by_male: notes.filter((n) => n.author_partner === 'male').length,
    notes_by_female: notes.filter((n) => n.author_partner === 'female').length,
    photos_count: raw.photos_count || 0,
    chapters_count: chapters.length,
    chat_count: raw.chat_count || 0,
    bucket_done: bucket.filter((b) => b.done).length,
    bucket_total: bucket.length,
    capsules_count: raw.capsules_count || 0,
    pings_total: raw.pings_total || 0,
    guess_rate: guessRate({
      total: scored.length,
      right: scored.filter((a) => a.guess_score === 'right').length,
      close: scored.filter((a) => a.guess_score === 'close').length,
    }),
    top_month: top ? { month: top[0], count: top[1] } : null,
    places_count: chapters.filter((c) => Number.isFinite(c.lat) && Number.isFinite(c.lng)).length,
  };
}

module.exports = { buildWrapped, chapterMonth };
