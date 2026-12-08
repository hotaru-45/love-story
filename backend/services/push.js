// Gửi Web Push tới mọi máy đã đăng ký của một người (partner). Subscription
// trả 404/410 (đã gỡ / hết hạn) thì xoá luôn.
const logger = require('../logger');

function isPushConfigured() {
  return Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY && process.env.VAPID_SUBJECT);
}

let configured = false;
function defaultSender() {
  const webpush = require('web-push');
  if (!configured) {
    webpush.setVapidDetails(process.env.VAPID_SUBJECT, process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);
    configured = true;
  }
  return (sub, body) => webpush.sendNotification(sub, body, { TTL: 60 * 60 * 24 });
}

// deps (chỉ dùng trong test): sender(sub, body) và model thay cho PushSubscriptions(tenant).
async function sendPushTo(tenant, partner, payload, deps = {}) {
  const model = deps.model || require('../models').PushSubscriptions(tenant);
  const sender = deps.sender || defaultSender();
  const subs = await model.find({ partner }).lean();
  const body = JSON.stringify(payload);
  let ok = 0;
  await Promise.all(
    subs.map(async (s) => {
      try {
        await sender({ endpoint: s.endpoint, keys: s.keys }, body);
        ok += 1;
      } catch (err) {
        if (err?.statusCode === 404 || err?.statusCode === 410) {
          await model.deleteOne({ endpoint: s.endpoint });
        } else {
          logger.error(`push to ${partner} failed: ${err?.statusCode || ''} ${err?.message}`);
        }
      }
    })
  );
  return ok;
}

module.exports = { sendPushTo, isPushConfigured };
