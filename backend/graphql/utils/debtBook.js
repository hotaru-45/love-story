// Logic thuần cho trang ẩn "Anh nợ em" (spec: docs/superpowers/specs/2026-12-10-anh-no-em-design.md).
const { hmacSHA512Hex, safeEqualHex } = require('./hmac');

const DEBT_ICONS = ['church', 'ring', 'invitation', 'dress', 'suit', 'photo', 'home', 'honeymoon', 'baby', 'aging', 'promise', 'other'];
const TITLE_MAX = 80;
const BODY_MAX = 1200;
const REPLY_MAX = 1200;
const QUESTION_MAX = 160;

// Trường của tấm thiệp → độ dài tối đa.
const INVITATION_LIMITS = {
  groom: 120,
  bride: 120,
  groom_family: 120,
  bride_family: 120,
  verse: 300,
  date_text: 300,
  lunar_text: 300,
  place_text: 300,
  closing: 300,
};
const INVITATION_KEYS = Object.keys(INVITATION_LIMITS);

const DEFAULT_QUESTION = 'Ngày mình bắt đầu yêu nhau? (dd/mm/yyyy)';

// "24/12/2025" ≡ "24 12 2025" ≡ "24122025"; "Đà Lạt" ≡ "da lat".
function normalizeAnswer(s) {
  return String(s ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function answerKey(tenant) {
  const { SECRET } = require('../../constants');
  return `${SECRET.SECRET_PASS}${tenant}:debt`;
}

function hashAnswer(answer, tenant) {
  return hmacSHA512Hex(normalizeAnswer(answer), answerKey(tenant));
}

function checkAnswer(answer, hash, tenant) {
  if (!normalizeAnswer(answer)) return false;
  return safeEqualHex(hashAnswer(answer, tenant), hash);
}

function cleanRequired(value, max, label) {
  const s = String(value ?? '').trim();
  if (!s) throw new Error(`${label} không được để trống`);
  if (s.length > max) throw new Error(`${label} tối đa ${max} ký tự`);
  return s;
}

const cleanDebtTitle = (t) => cleanRequired(t, TITLE_MAX, 'Món nợ');
const cleanQuestion = (q) => cleanRequired(q, QUESTION_MAX, 'Câu hỏi');

function cleanDebtBody(b) {
  const s = String(b ?? '').trim();
  if (s.length > BODY_MAX) throw new Error(`Đoạn kể tối đa ${BODY_MAX} ký tự`);
  return s;
}

// Lời em viết lại; rỗng = gỡ lời đáp.
function cleanReply(r) {
  const s = String(r ?? '').trim();
  if (s.length > REPLY_MAX) throw new Error(`Lời đáp tối đa ${REPLY_MAX} ký tự`);
  return s;
}

const cleanIcon = (i) => (DEBT_ICONS.includes(i) ? i : 'other');

// Chỉ giữ các trường được gửi lên (null/undefined = không đổi); chuỗi rỗng là hợp lệ.
function cleanInvitation(input) {
  const out = {};
  for (const key of INVITATION_KEYS) {
    const v = input?.[key];
    if (v === undefined || v === null) continue;
    const s = String(v).trim();
    if (s.length > INVITATION_LIMITS[key]) throw new Error(`Mỗi dòng trên thiệp tối đa ${INVITATION_LIMITS[key]} ký tự`);
    out[key] = s;
  }
  return out;
}

function defaultInvitation(settings) {
  return {
    groom: settings?.couple_person1 || 'Anh',
    bride: settings?.couple_person2 || 'Em',
    groom_family: 'Bố mẹ anh, những người đã thương em như con',
    bride_family: 'Bố mẹ em, những người anh chưa một lần được gặp',
    verse: 'Mình đã đi cùng nhau một đoạn rất đẹp, chỉ là không tới được cuối đường.',
    date_text: 'Một ngày không có trên lịch',
    lunar_text: 'Nhằm ngày … tháng … năm …, để trống mãi mãi',
    place_text: 'Một nơi chỉ có trong những lần mình nói vu vơ',
    closing: 'Sự hiện diện của em là niềm vinh hạnh mà anh không bao giờ có được.',
  };
}

// '2025-12-24T00:00:00' → '24/12/2025'
function defaultAnswerFromStartDate(startDate) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(startDate ?? ''));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
}

// Đáp án đang có hiệu lực. Sổ chưa có đáp án riêng (tạo lúc settings chưa có
// start_date) thì dùng start_date hiện tại — tránh khoá trang vĩnh viễn.
function effectiveAnswerHash(book, settings, tenant) {
  if (book?.answer_hash) return book.answer_hash;
  const def = defaultAnswerFromStartDate(settings?.start_date);
  return def ? hashAnswer(def, tenant) : '';
}

const DEFAULT_DEBTS = [
  {
    icon: 'church',
    title: 'một đám cưới',
    body: 'Anh đã nghĩ tới ngày đó nhiều lần hơn em tưởng: em bước vào, anh đứng chờ ở cuối lối đi, tay run hơn cả lần đầu nắm tay em. Ngày đó sẽ không đến nữa.',
  },
  {
    icon: 'invitation',
    title: 'một tấm thiệp cưới có tên hai đứa',
    body: 'Tấm thiệp ở trên kia là tấm duy nhất anh làm được. Không ai nhận, không ai đến, không ai chúc mừng.',
  },
  {
    icon: 'ring',
    title: 'một chiếc nhẫn',
    body: 'Anh chưa kịp hỏi số đo ngón tay em. Giờ thì không cần hỏi nữa.',
  },
  {
    icon: 'dress',
    title: 'một lần thấy em mặc váy cưới',
    body: 'Anh sẽ không bao giờ biết em đẹp thế nào trong chiếc váy trắng. Người khác sẽ biết.',
  },
  {
    icon: 'suit',
    title: 'một lần thưa chuyện với bố mẹ em',
    body: 'Em đã gặp bố mẹ anh, đã ngồi chung mâm cơm nhà anh. Còn anh chưa một lần mặc vest chỉnh tề đứng trước cửa nhà em, chưa một lần được thưa với bố mẹ em rằng anh thương con gái hai bác.',
  },
  {
    icon: 'photo',
    title: 'một bộ ảnh cưới',
    body: 'Mình có rất nhiều ảnh chung. Không có tấm nào mặc áo cưới.',
  },
  {
    icon: 'home',
    title: 'một căn nhà có hai cái tên',
    body: 'Một căn nhà nhỏ, có góc cho em trồng cây, có cái bếp cho anh nấu dở. Nó chỉ tồn tại trong mấy lần mình nói vu vơ trước khi ngủ.',
  },
  {
    icon: 'honeymoon',
    title: 'một chuyến trăng mật',
    body: 'Mình đã kể cho nhau nghe những nơi muốn đến. Anh sẽ đến vài nơi trong số đó, nhưng không phải cùng em.',
  },
  {
    icon: 'baby',
    title: 'những đứa con mình từng đặt tên',
    body: 'Mình từng đùa đặt tên cho tụi nhỏ. Những cái tên đó sẽ không có ai mang.',
  },
  {
    icon: 'aging',
    title: 'được già đi cùng em',
    body: 'Anh nợ em những buổi sáng bình thường, những năm tháng dài, và những nếp nhăn mà lẽ ra mình phải được thấy trên mặt nhau.',
  },
  {
    icon: 'promise',
    title: 'một lời hứa giữ được',
    body: 'Anh đã hứa với em rất nhiều thứ. Đây là món nợ lớn nhất, và anh biết mình không trả nổi.',
  },
];

// Trước khi có trường `reply`, lời đáp được viết nối vào sau lời gốc trong `body`.
// Chỉ tách khi phần đầu trùng từng chữ với lời gốc; khác thì trả null, không đoán.
function splitLegacyBody(body) {
  const text = String(body ?? '');
  const origin = DEFAULT_DEBTS.find((d) => text.startsWith(`${d.body}\n`));
  if (!origin) return null;
  const reply = text.slice(origin.body.length + 1).trim();
  return reply ? { body: origin.body, reply } : null;
}

// Sổ này là lời của anh: chỉ tài khoản nam được viết, sửa, đổi thiệp và câu hỏi.
const canWriteDebt = (me) => me?.partner === 'male';
// Chỉ em viết lời đáp mới; đã có lời đáp thì cả hai đều sửa, xoá được.
const canReplyDebt = (me) => me?.partner === 'female';
const canEditReply = (me, doc) => canReplyDebt(me) || (canWriteDebt(me) && Boolean(doc?.reply));

// Lệnh cập nhật khi lưu lời đáp. Anh sửa thì vẫn giữ chữ ký và ngày viết của em;
// bản cũ luôn được cất vào reply_history. Không có gì đổi thì trả null.
function replyUpdate(doc, reply, me, now = new Date()) {
  const old = doc.reply || '';
  if (reply === old) return null;
  const $set = { reply };
  if (!reply) Object.assign($set, { reply_name: '', reply_at: null });
  else if (canReplyDebt(me)) Object.assign($set, { reply_name: me.full_name || me.username, reply_at: now });
  return old ? { $set, $push: { reply_history: { reply: old, by: me._id, at: now } } } : { $set };
}

function shapeDebtItem(doc, me) {
  return {
    _id: String(doc._id),
    title: doc.title || '',
    body: doc.body || '',
    reply: doc.reply || '',
    reply_name: doc.reply_name || '',
    reply_at: doc.reply_at ? new Date(doc.reply_at).toISOString() : '',
    icon: cleanIcon(doc.icon),
    author_partner: doc.author_partner || '',
    author_name: doc.author_name || '',
    is_mine: Boolean(me && doc.author_id && doc.author_id === me._id),
    sort_order: doc.sort_order || 0,
    created_at: doc.created_at ? new Date(doc.created_at).toISOString() : '',
  };
}

// Chống dò đáp án: sai `max` lần thì khoá `windowMs`. Lưu trong bộ nhớ tiến trình
// (2 người dùng, 1 tiến trình), khởi động lại server thì đếm lại từ đầu.
function createAttemptLimiter({ max = 5, windowMs = 10 * 60 * 1000, now = Date.now } = {}) {
  const entries = new Map();

  function current(id) {
    const e = entries.get(id);
    if (e && e.lockedUntil && now() >= e.lockedUntil) {
      entries.delete(id);
      return null;
    }
    return e || null;
  }

  return {
    check(id) {
      const e = current(id);
      if (e?.lockedUntil) return { locked: true, retryInMin: Math.max(1, Math.ceil((e.lockedUntil - now()) / 60000)), left: 0 };
      return { locked: false, retryInMin: 0, left: max - (e?.count || 0) };
    },
    fail(id) {
      const e = current(id) || { count: 0, lockedUntil: 0 };
      e.count += 1;
      if (e.count >= max) e.lockedUntil = now() + windowMs;
      entries.set(id, e);
    },
    reset(id) {
      entries.delete(id);
    },
  };
}

module.exports = {
  DEBT_ICONS,
  INVITATION_KEYS,
  DEFAULT_QUESTION,
  DEFAULT_DEBTS,
  TITLE_MAX,
  BODY_MAX,
  REPLY_MAX,
  QUESTION_MAX,
  normalizeAnswer,
  hashAnswer,
  checkAnswer,
  cleanDebtTitle,
  cleanDebtBody,
  cleanReply,
  splitLegacyBody,
  cleanIcon,
  cleanQuestion,
  cleanInvitation,
  defaultInvitation,
  defaultAnswerFromStartDate,
  effectiveAnswerHash,
  shapeDebtItem,
  canWriteDebt,
  canReplyDebt,
  canEditReply,
  replyUpdate,
  createAttemptLimiter,
};
