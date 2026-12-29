// Guard dùng chung cho mọi mutation ghi dữ liệu của cặp đôi: tài khoản xem
// (partner rỗng) không được tạo bản ghi `partner: ''`.
function requirePartner(me) {
  if (!me) throw new Error('You are not authenticated!');
  if (!me.partner) throw new Error('Tài khoản này chỉ để xem, hãy đăng nhập bằng tài khoản riêng');
  return me;
}

async function getMemberOrThrow(context) {
  // require trễ để test các hàm thuần không phải nạp mongoose/models.
  const { getCurrentMember } = require('./coupleMember');
  return requirePartner(await getCurrentMember(context));
}

// Middleware cho resolversComposition: chặn tài khoản xem trước khi vào mutation.
const memberOnly = () => (next) => async (root, args, context, info) => {
  await getMemberOrThrow(context);
  return next(root, args, context, info);
};

const otherPartner = (p) => (p === 'male' ? 'female' : 'male');

module.exports = { requirePartner, getMemberOrThrow, memberOnly, otherPartner };
