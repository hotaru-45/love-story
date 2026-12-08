const { fromKey } = require('./coupleDate');

const BUCKET_CATEGORIES = ['travel', 'food', 'experience', 'home', 'other'];
const TITLE_MAX = 120;
const NOTE_MAX = 500;

function cleanBucketTitle(t) {
  const s = String(t ?? '').trim();
  if (!s) throw new Error('Điều muốn làm không được để trống');
  if (s.length > TITLE_MAX) throw new Error(`Tối đa ${TITLE_MAX} ký tự`);
  return s;
}

function cleanBucketNote(n) {
  const s = String(n ?? '').trim();
  if (s.length > NOTE_MAX) throw new Error(`Ghi chú tối đa ${NOTE_MAX} ký tự`);
  return s;
}

// Chương kỷ niệm sinh ra khi hoàn thành một điều muốn làm.
function chapterFromBucket(item, { done_at, note, photo }) {
  return {
    date: fromKey(done_at).toFormat('dd/MM/yyyy'),
    title: item.title,
    content: note || item.title,
    mood: 'happy',
    image: photo || '',
    has_voice_note: false,
    locked: false,
  };
}

// 'pending' là dấu nhận việc tạo chương tạm thời phía server, client chỉ thấy rỗng.
const publicChapterId = (id) => (id && id !== 'pending' ? String(id) : '');

module.exports = { publicChapterId, BUCKET_CATEGORIES, cleanBucketTitle, cleanBucketNote, chapterFromBucket, TITLE_MAX, NOTE_MAX };
