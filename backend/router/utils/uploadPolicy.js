// Chỉ nhận ảnh và âm thanh (ghi âm giọng nói). Chrome có thể báo bản ghi âm
// là video/webm nên nhận thêm đúng loại đó.
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

function isAllowedUpload(mimetype) {
  const m = String(mimetype || '').toLowerCase();
  return m.startsWith('image/') || m.startsWith('audio/') || m.startsWith('video/webm');
}

module.exports = { isAllowedUpload, MAX_UPLOAD_BYTES };
