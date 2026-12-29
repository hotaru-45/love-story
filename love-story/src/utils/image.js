// Đổi bề rộng ảnh Cloudinary ngay trên URL (xem CLOUDINARY_TRANSFORM trong
// loveStoryApi.js) để ô ảnh nhỏ không phải tải ảnh rộng 1600px. URL khác
// (/load-file cũ, blob:) giữ nguyên.
const FULL_WIDTH = 'w_1600,c_limit'

export function imageAt(url, width) {
  return url?.includes(FULL_WIDTH) ? url.replace(FULL_WIDTH, `w_${width},c_limit`) : url
}

// props cho <img>: trình duyệt tự chọn cỡ theo `sizes` và độ nét màn hình.
export function responsiveImage(url, sizes, widths = [400, 800, 1200, 1600]) {
  if (!url?.includes(FULL_WIDTH)) return { src: url }
  return { sizes, srcSet: widths.map((w) => `${imageAt(url, w)} ${w}w`).join(', '), src: url }
}
