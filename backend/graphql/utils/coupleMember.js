const { Users } = require('../../models');

// Đọc lại user từ DB theo `sub` trong token (đã được auth.authentication()
// xác thực chữ ký) — không dùng `payload.data` vì token cũ không có `partner`.
async function getCurrentMember(context) {
  const id = context?.payload?.sub;
  if (!id) return null;
  const user = await Users(context.tenant)
    .findOne({ _id: id, is_delete: { $ne: true } })
    .select({ username: 1, full_name: 1, partner: 1 })
    .lean();
  if (!user) return null;
  return { _id: String(user._id), username: user.username, full_name: user.full_name, partner: user.partner || '' };
}

module.exports = { getCurrentMember };
