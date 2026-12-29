// Các cặp tài khoản/mật khẩu mặc định từng ghi trong repo công khai — coi như
// ai cũng biết. Ở production không bao giờ cho đăng nhập bằng chúng, kể cả khi
// DB vẫn còn mật khẩu cũ. (Máy local vẫn dùng được để dev.)
const LEAKED = { love: '123456', sadmin: 'sadmin' };

function isLeakedLogin(username, password, env = process.env.NODE_ENV) {
  return env === 'production' && Object.hasOwn(LEAKED, username) && LEAKED[username] === password;
}

module.exports = { isLeakedLogin };
