const test = require('node:test');
const assert = require('node:assert/strict');

test('emailFor chọn mail theo partner', () => {
  process.env.REMINDER_TO = 'f@x';
  process.env.NOTIFY_TO = 'm@x';
  const { emailFor } = require('../services/notify');
  assert.equal(emailFor('female'), 'f@x');
  assert.equal(emailFor('male'), 'm@x');
});

test('notifyPartner không throw khi chưa cấu hình SMTP', async () => {
  delete process.env.SMTP_USER;
  delete process.env.SMTP_PASS;
  const { notifyPartner } = require('../services/notify');
  const r = await notifyPartner('t', 'male', { mail: { subject: 's', html: 'h', text: 't' } });
  assert.deepEqual(r, { mail: false, push: 0 });
});

test('siteUrl gắn hash', () => {
  delete process.env.SITE_URL;
  const { siteUrl } = require('../services/notify');
  assert.equal(siteUrl(), 'https://hotaru-45.github.io/love-story/');
  assert.equal(siteUrl('#capsules'), 'https://hotaru-45.github.io/love-story/#/home#capsules');
});
