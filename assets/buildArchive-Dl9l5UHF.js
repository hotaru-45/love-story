import{a as e,i as t}from"./auth-CD9Uczfr.js";import{Ot as n,V as r}from"./index-BsN7D-BP.js";var i={"&":`&amp;`,"<":`&lt;`,">":`&gt;`,'"':`&quot;`,"'":`&#39;`};function a(e){return String(e??``).replace(/[&<>"']/g,e=>i[e])}var o=e=>e?String(e).slice(0,10).split(`-`).reverse().join(`/`):``,s=e=>`<p class="pre">${a(e)}</p>`,c=`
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
`;function l(e,t,n){return n?`<section id="${e}"><h2>${a(t)}</h2>${n}</section>`:``}function u(e,t,n){let r=e&&t.get(e);return r?`<img src="${r}" alt="${a(n)}" loading="lazy">`:``}function d(e,t){let n=e&&t.get(e);return n?`<audio controls preload="none" src="${n}"></audio>`:``}function f(e,t){let n=e.settings,r=n.couple_person1||`Anh`,i=n.couple_person2||`Em`,f=e=>e===`male`?r:e===`female`?i:``,p=e.chapters.map(e=>`<article class="card">
        <p class="eyebrow">${a(e.date)}${e.place_name?` · ${a(e.place_name)}`:``}</p>
        <h3>${a(e.title)}</h3>
        ${u(e.image_url,t,e.title)}
        ${s(e.content)}
        ${e.hidden_thought?`<p class="dim pre">${a(e.hidden_thought)}</p>`:``}
        ${d(e.voice_url,t)}
      </article>`).join(``),m=e.gallery.map(e=>{let n=u(e.src_url,t,e.caption||`Ảnh kỷ niệm`);return n?`<figure>${n}${e.caption?`<figcaption>${a(e.caption)}</figcaption>`:``}</figure>`:``}).join(``),h=m?`<div class="grid">${m}</div>`:``,g=e.chat.length?`<div class="card chat">${e.chat.map(e=>`<div class="msg ${e.sender===`me`?`me`:``}">${a(e.text)}${e.time?` <span class="dim">${a(e.time)}</span>`:``}</div>`).join(``)}</div>`:``,_=e.answers.map(e=>`<div class="card"><p class="eyebrow">${o(e.date)}</p><h3>“${a(e.question)}”</h3>
        <div class="two">${[[`male`,e.male_answer],[`female`,e.female_answer]].map(([e,t])=>`<div class="paper"><p class="eyebrow">${a(f(e))}</p>${t?s(t):`<p class="dim">(không trả lời)</p>`}</div>`).join(``)}</div></div>`).join(``),v=e.notes.map(e=>`<div class="paper"><p class="eyebrow">${a(e.author_name||f(e.author_partner))} · ${o(e.created_at)}</p>${s(e.content)}</div>`).join(``),y=e.bucket.length?e.bucket.map(e=>`<div class="card"><h3>${e.done?`✓ `:``}${a(e.title)}</h3>
          ${e.done?`<p class="dim">Đã làm ngày ${o(e.done_at)}</p>`:`<p class="dim">Chưa làm</p>`}
          ${e.done_note?s(e.done_note):``}${u(e.photo_url,t,e.title)}</div>`).join(``):``,b=e.capsules.map(e=>`<div class="paper"><p class="eyebrow">${e.locked?`Sẽ mở`:`Mở`} ngày ${o(e.open_at)}</p><h3>${a(e.title)}</h3>
        ${e.content?s(e.content):``}${d(e.voice_url,t)}<p style="text-align:right;font-style:italic">— ${a(e.author_name||f(e.author_partner))}</p></div>`).join(``),x=e.debt?`<div class="card debt"><p class="eyebrow">Thiệp cưới chưa từng gửi</p>
        <h3>${a(e.debt.invitation.groom||r)} &amp; ${a(e.debt.invitation.bride||i)}</h3>
        ${e.debt.invitation.verse?s(e.debt.invitation.verse):``}</div>
        ${e.debt.items.map(e=>`<div class="card debt"><p class="eyebrow">Anh nợ em · chưa trả</p><h3>${a(e.title)}</h3>${e.body?s(e.body):``}${e.reply?`<div class="reply"><p class="eyebrow">${a(e.reply_name||i)} viết lại</p>${s(e.reply)}</div>`:``}</div>`).join(``)}`:``,S=n.final_letter_paragraphs?.length?`<div class="paper">${n.final_letter_title?`<h3>${a(n.final_letter_title)}</h3>`:``}${n.final_letter_paragraphs.map(s).join(``)}${n.final_letter_signature?`<p style="text-align:right;font-style:italic">${a(n.final_letter_signature)}</p>`:``}</div>`:``,C=[[`chuong`,`Những chương kỷ niệm`,p],[`anh`,`Ảnh`,h],[`tin-nhan`,`Tin nhắn`,g],[`tra-loi`,`Sổ câu trả lời`,_],[`note`,`Note`,v],[`muon-lam`,`Những điều muốn làm`,y],[`thu`,`Thư hẹn giờ`,b],[`no`,`Anh nợ em`,x],[`loi-cuoi`,`Lời cuối`,S]].filter(([,,e])=>e),w=e.checkin?`<p class="center muted">${e.checkin.full_days} ngày cùng điểm danh · chuỗi dài nhất ${e.checkin.best_streak} ngày</p>`:``;return`<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${a(r)} &amp; ${a(i)} · Bản lưu trữ</title><style>${c}</style></head>
<body><main>
<header class="center">
<p class="eyebrow">Bản lưu trữ · ${o(e.today)}</p>
<h1>${a(r)} &amp; ${a(i)}</h1>
${n.start_date?`<p class="muted">Từ ngày ${o(n.start_date)}</p>`:``}
${(n.tagline||[]).map(e=>`<p class="muted">${a(e)}</p>`).join(``)}
${u(n.hero_url,t,`Ảnh bìa`)}
${w}
<nav>${C.map(([e,t])=>`<a href="#${e}">${a(t)}</a>`).join(``)}</nav>
</header>
${C.map(([e,t,n])=>l(e,t,n)).join(``)}
<footer>Tạo ngày ${o(e.today)}. File này mở được bằng bất kỳ trình duyệt nào, không cần mạng.</footer>
</main></body></html>`}var p=4,m=`w_1200,q_auto,f_jpg`;function h(r){return/^https?:\/\//.test(r)?r.includes(`/image/upload/`)?r.replace(`/image/upload/`,`/image/upload/${m}/`):r:`${n}/load-file/${r}?${new URLSearchParams({token:e()||``,tenant:t()||``})}`}function g(e){let t=[e.settings.hero_url,...e.chapters.flatMap(e=>[e.image_url,e.voice_url]),...e.gallery.map(e=>e.src_url),...e.bucket.map(e=>e.photo_url),...e.capsules.map(e=>e.voice_url)];return[...new Set(t.filter(Boolean))]}var _=e=>new Promise((t,n)=>{let r=new FileReader;r.onload=()=>t(r.result),r.onerror=()=>n(r.error),r.readAsDataURL(e)});async function v({onProgress:e,signal:t}={}){e?.(0,1,`Đang lấy dữ liệu…`);let n=await r(),i=g(n),a=new Map,o=0,s=0;e?.(0,i.length,`Đang tải ảnh và giọng nói 0/${i.length}…`);async function c(){for(;s<i.length;){if(t?.aborted)throw new DOMException(`Đã huỷ`,`AbortError`);let n=i[s++];try{let e=await fetch(h(n),{signal:t});e.ok&&a.set(n,await _(await e.blob()))}catch(e){if(e?.name===`AbortError`)throw e}o+=1,e?.(o,i.length,`Đang tải ảnh và giọng nói ${o}/${i.length}…`)}}if(await Promise.all(Array.from({length:Math.min(p,i.length)},c)),t?.aborted)throw new DOMException(`Đã huỷ`,`AbortError`);let l=f(n,a);return{blob:new Blob([l],{type:`text/html;charset=utf-8`}),today:n.today,missing:i.length-a.size}}export{v as buildArchive};