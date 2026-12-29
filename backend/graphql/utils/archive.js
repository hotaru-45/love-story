// Bản lưu trữ: chọn lọc dữ liệu thuần, server quyết định cái gì được xuất ra file.
// - Thư hẹn giờ còn khoá của người kia: loại (cùng quy tắc shapeCapsuleForViewer).
// - Sổ nợ: chỉ khi tài khoản đã mở cổng; không bao giờ có answer_hash/unlocked_ids.
// - Câu trả lời: chỉ những ngày đã qua (hôm nay người kia có thể chưa được xem).
// - Settings: không có anniversary_password / secret_code.
const { shapeCapsuleForViewer } = require('./capsuleView');

const alive = (list) => (list || []).filter((x) => !x.is_delete);
const urlOf = (files, id) => (id ? files.get(String(id)) || null : null);
const iso = (v) => (v ? new Date(v).toISOString() : null);

function collectFileIds(raw) {
  const ids = [
    raw.settings?.hero_background,
    raw.settings?.final_background,
    ...(raw.chapters || []).flatMap((c) => [c.image, c.voice]),
    ...(raw.gallery || []).map((g) => g.src),
    ...(raw.bucket || []).map((b) => b.done_photo),
    ...(raw.capsules || []).map((c) => c.voice),
  ];
  return [...new Set(ids.filter(Boolean).map(String))];
}

function answerDays(answers, today) {
  const byDate = new Map();
  for (const a of answers || []) {
    if (!a.date || a.date >= today) continue;
    const d = byDate.get(a.date) || { date: a.date, question: '', male_answer: null, female_answer: null };
    d[`${a.partner}_answer`] = a.answer || null;
    d.question = d.question || a.question || '';
    byDate.set(a.date, d);
  }
  return [...byDate.values()].sort((a, b) => (a.date < b.date ? -1 : 1));
}

function filterArchive(raw, me, today) {
  const files = raw.files || new Map();
  const s = raw.settings || {};
  const unlocked = (raw.debt_unlocked_ids || []).map(String).includes(String(me?._id));

  return {
    generated_at: new Date().toISOString(),
    today,
    me_partner: me?.partner || '',
    settings: {
      couple_person1: s.couple_person1 || '',
      couple_person2: s.couple_person2 || '',
      start_date: s.start_date || '',
      tagline: s.tagline || [],
      love_quotes: s.love_quotes || [],
      final_letter_intro: s.final_letter_intro || [],
      final_letter_title: s.final_letter_title || '',
      final_letter_paragraphs: s.final_letter_paragraphs || [],
      final_letter_signature: s.final_letter_signature || '',
      hero_url: urlOf(files, s.hero_background),
    },
    chapters: alive(raw.chapters).filter((c) => !c.locked).map((c) => ({
      date: c.date || '',
      title: c.title || '',
      content: c.content || '',
      hidden_thought: c.hidden_thought || '',
      mood: c.mood || '',
      place_name: c.place_name || '',
      lat: Number.isFinite(c.lat) ? c.lat : null,
      lng: Number.isFinite(c.lng) ? c.lng : null,
      image_url: urlOf(files, c.image),
      voice_url: urlOf(files, c.voice),
    })),
    gallery: alive(raw.gallery).map((g) => ({ caption: g.caption || '', src_url: urlOf(files, g.src) })),
    chat: alive(raw.chat).map((m) => ({ sender: m.sender, text: m.text || '', time: m.time || '' })),
    notes: alive(raw.notes).map((n) => ({
      content: n.content || '',
      author_partner: n.author_partner || '',
      author_name: n.author_name || '',
      created_at: iso(n.created_at),
    })),
    answers: answerDays(raw.answers, today),
    bucket: alive(raw.bucket).map((b) => ({
      title: b.title || '',
      done: Boolean(b.done),
      done_at: b.done_at || '',
      done_note: b.done_note || '',
      photo_url: urlOf(files, b.done_photo),
    })),
    capsules: alive(raw.capsules)
      .map((doc) => ({ doc, view: shapeCapsuleForViewer(doc, me, today) }))
      .filter(({ view }) => !view.locked || view.is_mine)
      .map(({ view }) => ({
        title: view.title,
        content: view.content,
        author_name: view.author_name || '',
        author_partner: view.author_partner,
        open_at: view.open_at,
        locked: view.locked,
        voice_url: urlOf(files, view.voice),
      })),
    checkin: raw.checkin || null,
    debt:
      unlocked && raw.debt
        ? {
            invitation: raw.debt.invitation || {},
            items: alive(raw.debt.items).map((i) => ({ title: i.title || '', body: i.body || '', reply: i.reply || '', reply_name: i.reply_name || '', icon: i.icon || 'other' })),
          }
        : null,
  };
}

module.exports = { filterArchive, collectFileIds };
