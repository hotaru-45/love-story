// Nơi chốn của một chương kỷ niệm (ghim trên bản đồ "Những nơi mình đã đi").
const PLACE_NAME_MAX = 80;
const has = (v) => v !== undefined && v !== null;

// Trả phần cần cập nhật: {} nếu không gửi gì; clear_place → xoá ghim.
function cleanPlace({ place_name, lat, lng, clear_place } = {}) {
  if (clear_place) return { place_name: '', lat: null, lng: null };
  const out = {};
  if (has(place_name)) {
    const name = String(place_name).trim();
    if (name.length > PLACE_NAME_MAX) throw new Error(`Tên nơi tối đa ${PLACE_NAME_MAX} ký tự`);
    out.place_name = name;
  }
  if (has(lat) || has(lng)) {
    if (!has(lat) || !has(lng)) throw new Error('Cần cả hai toạ độ (vĩ độ và kinh độ)');
    const la = Number(lat);
    const ln = Number(lng);
    if (!Number.isFinite(la) || la < -90 || la > 90) throw new Error('Vĩ độ không hợp lệ');
    if (!Number.isFinite(ln) || ln < -180 || ln > 180) throw new Error('Kinh độ không hợp lệ');
    out.lat = la;
    out.lng = ln;
  }
  return out;
}

module.exports = { cleanPlace, PLACE_NAME_MAX };
