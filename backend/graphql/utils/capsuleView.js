const { fromKey } = require('./coupleDate');

const KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

// Kiểm tra ngày mở thư: đúng định dạng yyyy-MM-dd, là ngày có thật, và sau hôm nay.
function validateOpenAt(openAt, today) {
  const key = String(openAt ?? '').trim();
  if (!KEY_RE.test(key) || !fromKey(key).isValid) throw new Error('Ngày không hợp lệ');
  if (key <= today) throw new Error('Ngày mở phải sau hôm nay');
  return key;
}

const toIso = (v) => (v ? new Date(v).toISOString() : null);

// Server quyết định ai thấy gì: thư còn khoá thì người nhận KHÔNG nhận được
// nội dung (null ngay trong response), chỉ người viết mới đọc lại được.
function shapeCapsuleForViewer(doc, me, today) {
  const isMine = String(doc.author_id) === String(me?._id);
  const locked = today < doc.open_at;
  const readBy = doc.read_by || [];
  return {
    _id: String(doc._id),
    title: doc.title,
    content: locked && !isMine ? null : doc.content,
    // id file ghi âm: cùng quy tắc với nội dung (thư khoá thì người nhận không có).
    voice: locked && !isMine ? null : doc.voice || null,
    author_partner: doc.author_partner,
    author_name: doc.author_name,
    open_at: doc.open_at,
    days_left: Math.max(0, Math.round(fromKey(doc.open_at).diff(fromKey(today), 'days').days)),
    locked,
    is_mine: isMine,
    unread: !locked && !isMine && !readBy.includes(me?.partner),
    created_at: toIso(doc.created_at),
  };
}

module.exports = { shapeCapsuleForViewer, validateOpenAt };
