// Cài đặt web của từng tài khoản. Danh sách bộ màu, nền... nằm ở FE (utils/theme.js) và
// FE tự bỏ giá trị lạ, nên ở đây chỉ kiểm tra dạng: thêm bộ màu mới không phải sửa BE.
const NAMES = ['theme', 'backdrop', 'ambience', 'headingFont'];
const FLAGS = ['music', 'reducedMotion', 'performanceMode'];

// Chỉ trả các mục được gửi lên, để hai máy đổi hai mục khác nhau không đè nhau.
function cleanPreferences(input) {
  const change = {};
  for (const key of NAMES) {
    if (input?.[key] == null) continue;
    if (!/^[a-z]{1,20}$/.test(input[key])) throw new Error('Lựa chọn trang trí không hợp lệ');
    change[key] = input[key];
  }
  for (const key of FLAGS) if (typeof input?.[key] === 'boolean') change[key] = input[key];
  if (input?.hue != null) {
    if (!Number.isInteger(input.hue) || input.hue < 0 || input.hue > 360) throw new Error('Màu tự pha không hợp lệ');
    change.hue = input.hue;
  }
  if (!Object.keys(change).length) throw new Error('Chưa có cài đặt nào để lưu');
  return change;
}

module.exports = { cleanPreferences };
