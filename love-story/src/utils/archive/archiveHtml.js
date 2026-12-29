import { escapeHtml as e } from './escapeHtml.js'

const fmtKey = (key) => (key ? String(key).slice(0, 10).split('-').reverse().join('/') : '')
const para = (text) => `<p class="pre">${e(text)}</p>`

const CSS = `
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:#0d0a10;color:#f6e9ee;font:16px/1.65 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{max-width:760px;margin:0 auto;padding:48px 20px 96px}
h1,h2,h3{font-family:Georgia,"Times New Roman",serif;font-weight:500;line-height:1.2;margin:0}
h1{font-size:44px;text-align:center}h2{font-size:32px;margin:72px 0 20px;padding-top:12px;border-top:1px solid rgba(255,255,255,.1)}
h3{font-size:22px}
.eyebrow{color:#e6c48a;font-size:12px;letter-spacing:.28em;text-transform:uppercase;margin:0 0 6px}
.muted{color:#cdbcc7}.dim{color:#a08d99;font-size:14px}.center{text-align:center}.pre{white-space:pre-wrap}
nav{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:28px 0 0}
nav a{color:#f6e9ee;text-decoration:none;border:1px solid rgba(255,255,255,.12);border-radius:999px;padding:6px 14px;font-size:14px}
.card{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.09);border-radius:22px;padding:20px;margin:0 0 16px}
.paper{background:#fbf6ee;color:#3a2a30;border-radius:18px;padding:18px;margin:0 0 12px}
.paper .eyebrow{color:#be123c}
img{display:block;max-width:100%;height:auto;border-radius:16px;margin:12px 0}
audio{width:100%;margin:10px 0}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px}
.grid figure{margin:0}.grid img{margin:0;aspect-ratio:1;object-fit:cover;width:100%}
figcaption{font-size:13px;color:#cdbcc7;margin-top:6px}
.chat{display:flex;flex-direction:column;gap:8px}
.msg{max-width:80%;padding:8px 14px;border-radius:18px;background:rgba(255,255,255,.08)}
.msg.me{align-self:flex-end;background:#be123c}
.two{display:grid;gap:12px}@media(min-width:620px){.two{grid-template-columns:1fr 1fr}}
.tag{display:inline-block;font-size:12px;border-radius:999px;padding:2px 10px;background:rgba(230,196,138,.15);color:#f3dfb8}
.debt{background:#efe5d2;color:#3e3025}.debt .eyebrow{color:#7d2b22}
.debt .reply{background:#fffdf8;color:#2c3e57;padding:14px 16px;margin:14px 0 0}.debt .reply .eyebrow{color:#2c3e57}
footer{margin-top:80px;text-align:center;color:#a08d99;font-size:13px}
@media print{body{background:#fff;color:#000}.card,.msg{background:#f4f4f4;color:#000}}
`

function section(id, title, body) {
  if (!body) return ''
  return `<section id="${id}"><h2>${e(title)}</h2>${body}</section>`
}

function img(url, assets, alt) {
  const src = url && assets.get(url)
  return src ? `<img src="${src}" alt="${e(alt)}" loading="lazy">` : ''
}

function audio(url, assets) {
  const src = url && assets.get(url)
  return src ? `<audio controls preload="none" src="${src}"></audio>` : ''
}

// Dựng một file HTML tự chứa (ảnh/âm thanh đã nhúng sẵn dạng data URL trong `assets`).
export function renderArchiveHtml(d, assets) {
  const s = d.settings
  const male = s.couple_person1 || 'Anh'
  const female = s.couple_person2 || 'Em'
  const nameOf = (p) => (p === 'male' ? male : p === 'female' ? female : '')

  const chapters = d.chapters
    .map(
      (c) => `<article class="card">
        <p class="eyebrow">${e(c.date)}${c.place_name ? ` · ${e(c.place_name)}` : ''}</p>
        <h3>${e(c.title)}</h3>
        ${img(c.image_url, assets, c.title)}
        ${para(c.content)}
        ${c.hidden_thought ? `<p class="dim pre">${e(c.hidden_thought)}</p>` : ''}
        ${audio(c.voice_url, assets)}
      </article>`,
    )
    .join('')

  const figures = d.gallery
    .map((g) => {
      const pic = img(g.src_url, assets, g.caption || 'Ảnh kỷ niệm')
      return pic ? `<figure>${pic}${g.caption ? `<figcaption>${e(g.caption)}</figcaption>` : ''}</figure>` : ''
    })
    .join('')
  const gallery = figures ? `<div class="grid">${figures}</div>` : ''

  const chat = d.chat.length
    ? `<div class="card chat">${d.chat
        .map((m) => `<div class="msg ${m.sender === 'me' ? 'me' : ''}">${e(m.text)}${m.time ? ` <span class="dim">${e(m.time)}</span>` : ''}</div>`)
        .join('')}</div>`
    : ''

  const answers = d.answers
    .map(
      (a) => `<div class="card"><p class="eyebrow">${fmtKey(a.date)}</p><h3>“${e(a.question)}”</h3>
        <div class="two">${[
          ['male', a.male_answer],
          ['female', a.female_answer],
        ]
          .map(([p, t]) => `<div class="paper"><p class="eyebrow">${e(nameOf(p))}</p>${t ? para(t) : '<p class="dim">(không trả lời)</p>'}</div>`)
          .join('')}</div></div>`,
    )
    .join('')

  const notes = d.notes
    .map((n) => `<div class="paper"><p class="eyebrow">${e(n.author_name || nameOf(n.author_partner))} · ${fmtKey(n.created_at)}</p>${para(n.content)}</div>`)
    .join('')

  const bucket = d.bucket.length
    ? d.bucket
        .map(
          (b) => `<div class="card"><h3>${b.done ? '✓ ' : ''}${e(b.title)}</h3>
          ${b.done ? `<p class="dim">Đã làm ngày ${fmtKey(b.done_at)}</p>` : '<p class="dim">Chưa làm</p>'}
          ${b.done_note ? para(b.done_note) : ''}${img(b.photo_url, assets, b.title)}</div>`,
        )
        .join('')
    : ''

  const capsules = d.capsules
    .map(
      (c) => `<div class="paper"><p class="eyebrow">${c.locked ? 'Sẽ mở' : 'Mở'} ngày ${fmtKey(c.open_at)}</p><h3>${e(c.title)}</h3>
        ${c.content ? para(c.content) : ''}${audio(c.voice_url, assets)}<p style="text-align:right;font-style:italic">— ${e(c.author_name || nameOf(c.author_partner))}</p></div>`,
    )
    .join('')

  const debt = d.debt
    ? `<div class="card debt"><p class="eyebrow">Thiệp cưới chưa từng gửi</p>
        <h3>${e(d.debt.invitation.groom || male)} &amp; ${e(d.debt.invitation.bride || female)}</h3>
        ${d.debt.invitation.verse ? para(d.debt.invitation.verse) : ''}</div>
        ${d.debt.items.map((i) => `<div class="card debt"><p class="eyebrow">Anh nợ em · chưa trả</p><h3>${e(i.title)}</h3>${i.body ? para(i.body) : ''}${i.reply ? `<div class="reply"><p class="eyebrow">${e(i.reply_name || female)} viết lại</p>${para(i.reply)}</div>` : ''}</div>`).join('')}`
    : ''

  const letter = s.final_letter_paragraphs?.length
    ? `<div class="paper">${s.final_letter_title ? `<h3>${e(s.final_letter_title)}</h3>` : ''}${s.final_letter_paragraphs.map(para).join('')}${
        s.final_letter_signature ? `<p style="text-align:right;font-style:italic">${e(s.final_letter_signature)}</p>` : ''
      }</div>`
    : ''

  const parts = [
    ['chuong', 'Những chương kỷ niệm', chapters],
    ['anh', 'Ảnh', gallery],
    ['tin-nhan', 'Tin nhắn', chat],
    ['tra-loi', 'Sổ câu trả lời', answers],
    ['note', 'Note', notes],
    ['muon-lam', 'Những điều muốn làm', bucket],
    ['thu', 'Thư hẹn giờ', capsules],
    ['no', 'Anh nợ em', debt],
    ['loi-cuoi', 'Lời cuối', letter],
  ].filter(([, , body]) => body)

  const stats = d.checkin ? `<p class="center muted">${d.checkin.full_days} ngày cùng điểm danh · chuỗi dài nhất ${d.checkin.best_streak} ngày</p>` : ''

  return `<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${e(male)} &amp; ${e(female)} · Bản lưu trữ</title><style>${CSS}</style></head>
<body><main>
<header class="center">
<p class="eyebrow">Bản lưu trữ · ${fmtKey(d.today)}</p>
<h1>${e(male)} &amp; ${e(female)}</h1>
${s.start_date ? `<p class="muted">Từ ngày ${fmtKey(s.start_date)}</p>` : ''}
${(s.tagline || []).map((t) => `<p class="muted">${e(t)}</p>`).join('')}
${img(s.hero_url, assets, 'Ảnh bìa')}
${stats}
<nav>${parts.map(([id, title]) => `<a href="#${id}">${e(title)}</a>`).join('')}</nav>
</header>
${parts.map(([id, title, body]) => section(id, title, body)).join('')}
<footer>Tạo ngày ${fmtKey(d.today)}. File này mở được bằng bất kỳ trình duyệt nào, không cần mạng.</footer>
</main></body></html>`
}
