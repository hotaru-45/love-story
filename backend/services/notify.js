// Một cửa gửi thông báo cho một người trong cặp đôi: mail (theo partner) và
// push (nối ở Phase 7). Không bao giờ throw — lỗi chỉ ghi log để không chặn
// request hay việc hằng ngày.
const logger = require('../logger');
const { sendMail, isMailConfigured } = require('../utils/mailer');

const DEFAULT_SITE = 'https://hotaru-45.github.io/love-story/';

function emailFor(partner) {
  if (partner === 'female') return process.env.REMINDER_TO;
  if (partner === 'male') return process.env.NOTIFY_TO;
  return undefined;
}

function siteUrl(hash) {
  return (process.env.SITE_URL || DEFAULT_SITE) + (hash ? '#/home' + hash : '');
}

async function sendPush(tenant, partner, payload) {
  const { sendPushTo, isPushConfigured } = require('./push');
  if (!isPushConfigured()) return 0;
  return sendPushTo(tenant, partner, payload);
}

async function notifyPartner(tenant, partner, { mail, push } = {}) {
  const result = { mail: false, push: 0 };
  if (mail) {
    const to = emailFor(partner);
    if (to && isMailConfigured()) {
      try {
        await sendMail({ to, ...mail });
        result.mail = true;
      } catch (err) {
        logger.error(`notifyPartner mail (${partner}) failed: ${err.message}`);
      }
    }
  }
  if (push) {
    try {
      result.push = await sendPush(tenant, partner, push);
    } catch (err) {
      logger.error(`notifyPartner push (${partner}) failed: ${err.message}`);
    }
  }
  return result;
}

// Có ít nhất một kênh (mail hoặc push) tới được người nhận.
const delivered = (results) => results.some((r) => r?.mail || r?.push > 0);

module.exports = { emailFor, siteUrl, notifyPartner, delivered };
