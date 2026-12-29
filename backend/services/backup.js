// Việc hằng ngày: sao lưu tự động, gửi về mail NOTIFY_TO dưới dạng file mã hoá.
// - Dữ liệu (mọi collection trừ log): mỗi 7 ngày một bản đầy đủ.
// - Ảnh / ghi âm: mỗi file gửi đúng một lần, chia nhiều mail nếu nhiều.
// Cần BACKUP_PASSPHRASE; thiếu thì bỏ qua. Mở lại bằng tools/restoreBackup.js.
const path = require('path');
const { mongo } = require('mongoose');
const logger = require('../logger');
const { encrypt } = require('../utils/backupCrypto');
const { mailLayout } = require('./mailTemplate');

const { EJSON } = mongo.BSON;
const DATA_EVERY_DAYS = 7;
const MIN_PASSPHRASE = 12;
// Gmail nhận tối đa 25 MB sau khi base64 (~ +37%).
const MAX_MAIL_BYTES = 16 * 1024 * 1024;
const STATE = 'backup-states';
// Log và đăng ký thông báo theo thiết bị: không phải kỷ niệm, khôi phục cũng vô nghĩa.
const SKIP = new Set(['logs-apis', 'logs-logins', 'system-logs', 'block-login-accesses', 'push-subscriptions', STATE]);

const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
const dataDue = (last, today) => !last || daysBetween(last, today) >= DATA_EVERY_DAYS;

async function dumpDb(db) {
  const out = {};
  const infos = await db.listCollections({}, { nameOnly: true }).toArray();
  for (const { name } of infos) {
    if (SKIP.has(name) || name.startsWith('system.')) continue;
    out[name] = await db.collection(name).find({}).toArray();
  }
  return out;
}

async function downloadFile(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

// Gom file chưa sao lưu cho tới khi đầy mail. File lỗi thì ghi lại rồi đi tiếp,
// không để một ảnh hỏng chặn các ảnh sau.
async function collectFiles(pending, budget, passphrase, download) {
  const attachments = [];
  const done = [];
  const failed = [];
  let used = 0;
  let left = 0;
  for (const [i, f] of pending.entries()) {
    let raw;
    try {
      raw = await download(f.FILE);
    } catch (err) {
      logger.error(`backup file ${f._id}: ${err.message}`);
      failed.push(String(f._id));
      continue;
    }
    // Mail trống thì luôn nhận ít nhất một file (upload tối đa 15 MB nên vẫn vừa).
    if (used > 0 && used + raw.length > budget) {
      left = pending.length - i;
      break;
    }
    used += raw.length;
    const ext = path.extname(new URL(f.FILE).pathname).replace(/[^.a-z0-9]/gi, '') || '.bin';
    attachments.push({ filename: `${f._id}${ext}.lsbak`, content: encrypt(raw, passphrase) });
    done.push(String(f._id));
  }
  return { attachments, done, failed, left };
}

function buildMail({ today, hasData, done, failed, left }) {
  const lines = [];
  if (hasData) lines.push('Bản đầy đủ mọi chữ hai đứa đã viết, tính tới hôm nay.');
  if (done.length) lines.push(`${done.length} ảnh / ghi âm chưa từng được sao lưu.`);
  if (left) lines.push(`Còn ${left} file nữa, sẽ gửi tiếp vào ngày mai.`);
  if (failed.length) lines.push(`${failed.length} file không tải được, sẽ thử lại sau: ${failed.join(', ')}.`);
  lines.push('File đã mã hoá, chỉ mở được bằng cụm mật khẩu sao lưu. Đừng xoá mail này.');
  return {
    subject: `Bản sao lưu Love Story · ${today}`,
    text: lines.join('\n'),
    html: mailLayout({
      emblem: '🗝️',
      heading: 'Bản sao lưu',
      bodyHtml: lines.map((l) => `<p style="margin:0 0 10px">${l}</p>`).join(''),
    }),
  };
}

function defaultDeps(tenant) {
  const models = require('../models');
  const { sendMail, isMailConfigured } = require('../utils/mailer');
  return {
    db: () => models.Users(tenant).db.db,
    masterDb: () => models.Companies().db.db,
    passphrase: process.env.BACKUP_PASSPHRASE || '',
    to: isMailConfigured() ? process.env.NOTIFY_TO : '',
    send: sendMail,
    download: downloadFile,
  };
}

async function runBackup({ tenant, today, test }, deps = defaultDeps(tenant)) {
  if (test) return { skipped: 'test' };
  const { passphrase, to, send, download } = deps;
  if (!passphrase) return { skipped: 'chưa đặt BACKUP_PASSPHRASE' };
  if (passphrase.length < MIN_PASSPHRASE) return { skipped: `BACKUP_PASSPHRASE phải từ ${MIN_PASSPHRASE} ký tự` };
  if (!to) return { skipped: 'chưa cấu hình mail' };

  const db = deps.db();
  const states = db.collection(STATE);
  await states.updateOne({ _id: 'main' }, { $setOnInsert: { last_run: '', last_data: '', files: [] } }, { upsert: true });
  // Nhận phần atomic: mỗi ngày chỉ một lần chạy.
  const claimed = await states.updateOne({ _id: 'main', last_run: { $ne: today } }, { $set: { last_run: today } });
  if (claimed.modifiedCount !== 1) return { sent: false, reason: 'hôm nay đã chạy' };

  try {
    const state = await states.findOne({ _id: 'main' });
    const attachments = [];
    const hasData = dataDue(state.last_data, today);
    if (hasData) {
      const dump = { version: 1, today, tenant: await dumpDb(db), master: await dumpDb(deps.masterDb()) };
      const content = encrypt(Buffer.from(EJSON.stringify(dump, { relaxed: false })), passphrase);
      attachments.push({ filename: `love-story-${today}.data.lsbak`, content });
    }
    const saved = new Set(state.files);
    const pending = (await db.collection('upload-files').find({ FILE: /^https?:/ }).project({ FILE: 1 }).toArray()).filter(
      (f) => !saved.has(String(f._id))
    );
    const budget = MAX_MAIL_BYTES - attachments.reduce((n, a) => n + a.content.length, 0);
    const files = await collectFiles(pending, budget, passphrase, download);
    attachments.push(...files.attachments);
    if (!attachments.length) return { sent: false, reason: 'không có gì mới', failed: files.failed.length };

    await send({ to, ...buildMail({ today, hasData, ...files }), attachments });
    await states.updateOne(
      { _id: 'main' },
      { ...(hasData && { $set: { last_data: today } }), $addToSet: { files: { $each: files.done } } }
    );
    return { sent: true, data: hasData, files: files.done.length, left: files.left, failed: files.failed.length };
  } catch (err) {
    // Trả lại phần để lần chạy sau thử lại.
    await states.updateOne({ _id: 'main' }, { $set: { last_run: '' } });
    throw err;
  }
}

module.exports = { runBackup, collectFiles, dataDue };
