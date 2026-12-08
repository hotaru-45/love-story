// Khung HTML dùng chung cho mọi mail của Love Story: nền đêm, thẻ giấy kem,
// nút hồng. Nội dung (bodyHtml) do nơi gọi tự escape.
const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function mailLayout({ heading, bodyHtml, ctaText, ctaUrl, signature, footnote, emblem }) {
  const rows = [];
  if (emblem) rows.push(`<tr><td align="center" style="font-size:40px;line-height:1">${emblem}</td></tr>`);
  rows.push(
    `<tr><td align="${emblem ? 'center' : 'left'}" style="${emblem ? 'padding-top:12px;' : ''}font-family:'Times New Roman',Times,serif;font-size:24px;color:#be123c">${escapeHtml(heading)}</td></tr>`
  );
  rows.push(`<tr><td style="padding-top:18px;font-size:16px;line-height:1.6;color:#3a2a30">${bodyHtml}</td></tr>`);
  if (ctaText && ctaUrl) {
    rows.push(`<tr><td align="center" style="padding-top:28px">
        <a href="${escapeHtml(ctaUrl)}" style="display:inline-block;background:#e11d48;color:#ffffff;text-decoration:none;font-weight:600;font-size:16px;padding:14px 28px;border-radius:999px">${escapeHtml(ctaText)}</a>
      </td></tr>`);
  }
  if (signature) {
    rows.push(
      `<tr><td align="right" style="padding-top:28px;font-family:'Times New Roman',Times,serif;font-style:italic;font-size:18px;color:#be123c">— ${escapeHtml(signature)}</td></tr>`
    );
  }
  const foot = footnote
    ? `<p style="max-width:480px;margin:16px auto 0;font-size:12px;color:#a08d99">${escapeHtml(footnote)}</p>`
    : '';
  return `<!doctype html><html lang="vi"><body style="margin:0;background:#0d0a10;padding:32px 16px;font-family:'Segoe UI',Roboto,Arial,sans-serif">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center">
    <table role="presentation" width="100%" style="max-width:480px;background:#fbf6ee;border-radius:24px;padding:36px 32px;color:#3a2a30" cellspacing="0" cellpadding="0">
      ${rows.join('\n      ')}
    </table>
    ${foot}
  </td></tr></table></body></html>`;
}

module.exports = { mailLayout, escapeHtml };
