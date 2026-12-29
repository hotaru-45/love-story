const nodemailer = require('nodemailer');

// Gmail SMTP: SMTP_USER = địa chỉ Gmail gửi đi, SMTP_PASS = "App Password"
// 16 ký tự (Google Account → Security → 2-Step Verification → App passwords),
// KHÔNG phải mật khẩu đăng nhập Gmail.
let transporter = null;

function isMailConfigured() {
  return Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
}

function getTransporter() {
  if (transporter) return transporter;
  const port = Number(process.env.SMTP_PORT || 465);
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  return transporter;
}

async function sendMail({ to, subject, html, text, attachments }) {
  if (!isMailConfigured()) throw new Error('SMTP chưa cấu hình (SMTP_USER / SMTP_PASS)');
  const fromName = process.env.MAIL_FROM_NAME || 'Love Story';
  return getTransporter().sendMail({
    from: `"${fromName}" <${process.env.SMTP_USER}>`,
    to,
    subject,
    html,
    text,
    attachments,
  });
}

module.exports = { sendMail, isMailConfigured };
