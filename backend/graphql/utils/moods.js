// Cảm xúc chọn kèm khi điểm danh. '' = chưa chọn.
const MOODS = ['', 'happy', 'loving', 'calm', 'tired', 'sad', 'missing'];

function cleanMood(v) {
  if (v === undefined || v === null) return '';
  if (!MOODS.includes(v)) throw new Error('Cảm xúc không hợp lệ');
  return v;
}

// Gom bản ghi điểm danh theo ngày → { date, male, female, male_mood, female_mood }, sắp tăng dần.
function groupDays(rows) {
  const byDate = new Map();
  for (const r of rows) {
    const d = byDate.get(r.date) || { date: r.date, male: false, female: false, male_mood: '', female_mood: '' };
    d[r.partner] = true;
    d[`${r.partner}_mood`] = r.mood || '';
    byDate.set(r.date, d);
  }
  return [...byDate.values()].sort((a, b) => (a.date < b.date ? -1 : 1));
}

module.exports = { MOODS, cleanMood, groupDays };
