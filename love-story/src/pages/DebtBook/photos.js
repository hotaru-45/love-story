// Ảnh thật cho trang "Anh nợ em". Tất cả từ Pexels (giấy phép Pexels: dùng miễn phí,
// không bắt buộc ghi nguồn; vẫn ghi để tôn trọng tác giả). Đã thu nhỏ, chuyển WebP,
// nằm trong public/debt/ (không vào precache của PWA: globPatterns không có webp).
const base = `${import.meta.env.BASE_URL}debt/`

export const PHOTOS = {
  // pexels.com/photo/4374417 (Jonathan Borba): váy cưới treo bên cửa sổ đầy nắng
  gownWindow: { src: `${base}gown-window.webp`, width: 1100, height: 1650 },
  // pexels.com/photo/13077053: vest trắng cài hoa, treo trên móc
  suit: { src: `${base}suit-white.webp`, width: 1200, height: 799 },
  // pexels.com/photo/26811968: váy ren treo trên cửa gỗ chớp
  gownLace: { src: `${base}gown-lace.webp`, width: 900, height: 1350 },
  // pexels.com/photo/23020969: váy trắng đen bên cửa sổ
  gownShadow: { src: `${base}gown-shadow.webp`, width: 1000, height: 2000 },
}
