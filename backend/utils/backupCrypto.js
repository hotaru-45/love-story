// Khung file .lsbak: "LSBK1" | salt(16) | iv(12) | tag(16) | AES-256-GCM(gzip(data)).
// Khoá sinh từ cụm mật khẩu bằng scrypt; sai cụm mật khẩu hoặc file hỏng thì
// GCM báo lỗi chứ không trả dữ liệu rác.
const { createCipheriv, createDecipheriv, randomBytes, scryptSync } = require('crypto');
const { gzipSync, gunzipSync } = require('zlib');

const MAGIC = Buffer.from('LSBK1');
const HEAD = MAGIC.length + 16 + 12 + 16;
const keyOf = (passphrase, salt) => scryptSync(passphrase, salt, 32, { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });

function encrypt(data, passphrase) {
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', keyOf(passphrase, salt), iv);
  const body = Buffer.concat([cipher.update(gzipSync(data)), cipher.final()]);
  return Buffer.concat([MAGIC, salt, iv, cipher.getAuthTag(), body]);
}

function decrypt(file, passphrase) {
  if (file.length < HEAD || !file.subarray(0, 5).equals(MAGIC)) throw new Error('Không phải file sao lưu Love Story');
  const salt = file.subarray(5, 21);
  const decipher = createDecipheriv('aes-256-gcm', keyOf(passphrase, salt), file.subarray(21, 33));
  decipher.setAuthTag(file.subarray(33, 49));
  let zipped;
  try {
    zipped = Buffer.concat([decipher.update(file.subarray(HEAD)), decipher.final()]);
  } catch {
    throw new Error('Sai cụm mật khẩu hoặc file đã hỏng');
  }
  return gunzipSync(zipped);
}

module.exports = { encrypt, decrypt };
