const test = require('node:test');
const assert = require('node:assert/strict');
const { mailLayout, escapeHtml } = require('../services/mailTemplate');

test('mailLayout escape tiêu đề và gắn link nút', () => {
  const html = mailLayout({ heading: '<b>', bodyHtml: 'x', ctaText: 'Mở', ctaUrl: 'https://a' });
  assert.match(html, /&lt;b&gt;/);
  assert.match(html, /href="https:\/\/a"/);
});

test('escapeHtml', () => {
  assert.equal(escapeHtml(`<a href="x">'&`), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;');
});
