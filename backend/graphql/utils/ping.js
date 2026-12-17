// Ping "một cái chạm": ôm / hôn / nhớ / chúc ngủ ngon gửi cho người kia.
const PING_KINDS = ['hug', 'kiss', 'miss', 'goodnight'];
const PING_COOLDOWN_MS = 30000;
const PING_DAILY_MAX = 20;

const COPY = {
  hug: (n) => ({ title: 'Một cái ôm 🤍', body: `${n} vừa ôm bạn một cái thật chặt.` }),
  kiss: (n) => ({ title: 'Một nụ hôn', body: `${n} vừa gửi bạn một nụ hôn.` }),
  miss: (n) => ({ title: 'Đang nhớ bạn', body: `${n} đang nhớ bạn đó.` }),
  goodnight: (n) => ({ title: 'Ngủ ngon nhé', body: `${n} chúc bạn ngủ thật ngon.` }),
};

function cleanKind(kind) {
  if (!PING_KINDS.includes(kind)) throw new Error('Loại cái chạm không hợp lệ');
  return kind;
}

// Trả câu báo lỗi khi bị giới hạn, null khi được gửi.
function checkPingLimit(lastAt, countToday, now = new Date()) {
  if (countToday >= PING_DAILY_MAX) return `Hôm nay đã gửi đủ ${PING_DAILY_MAX} cái chạm rồi, để dành mai nhé`;
  if (lastAt && now.getTime() - new Date(lastAt).getTime() < PING_COOLDOWN_MS) {
    return 'Từ từ thôi, đợi chút rồi gửi tiếp nhé';
  }
  return null;
}

function pingCopy(kind, fromName) {
  return COPY[cleanKind(kind)](fromName || 'Người ấy');
}

function summarizePings(rows) {
  return PING_KINDS.map((kind) => ({ kind, count: rows.filter((r) => r.kind === kind).length }));
}

module.exports = { PING_KINDS, PING_COOLDOWN_MS, PING_DAILY_MAX, cleanKind, checkPingLimit, pingCopy, summarizePings };
