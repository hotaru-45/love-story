const { hashPassword, verifyPassword } = require('../graphql/utils/passwordHash');

// Mật khẩu cũ từng ghi cứng trong repo public — coi như đã lộ.
const LEAKED_PASSWORD = '123456';

// Quyết định làm gì với tài khoản xem `love` khi server khởi động:
//   create — chưa có, có VIEWER_PASSWORD → tạo
//   skip   — chưa có, thiếu VIEWER_PASSWORD → không tạo
//   update — đã có, mật khẩu khác VIEWER_PASSWORD → đổi (xoay mật khẩu đã lộ)
//   keep   — giữ nguyên; weak=true nếu vẫn là mật khẩu đã lộ
async function planViewerPassword(existingUser, viewerPassword, pepper) {
  if (!existingUser) {
    if (!viewerPassword) return { action: 'skip' };
    return { action: 'create', hash: await hashPassword(viewerPassword, pepper) };
  }
  if (viewerPassword) {
    if (await verifyPassword(viewerPassword, existingUser.password, pepper)) return { action: 'keep' };
    return { action: 'update', hash: await hashPassword(viewerPassword, pepper) };
  }
  return { action: 'keep', weak: await verifyPassword(LEAKED_PASSWORD, existingUser.password, pepper) };
}

module.exports = { planViewerPassword };
