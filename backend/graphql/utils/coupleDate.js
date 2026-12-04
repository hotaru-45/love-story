const { DateTime } = require('luxon');

// "Ngày" điểm danh luôn tính theo giờ Việt Nam ở server — không tin giờ máy
// người dùng (đổi giờ điện thoại là điểm danh hộ được ngày khác).
const ZONE = 'Asia/Ho_Chi_Minh';
const FORMAT = 'yyyy-MM-dd';

const now = () => DateTime.now().setZone(ZONE);
const todayKey = () => now().toFormat(FORMAT);
const toKey = (dt) => dt.setZone(ZONE).toFormat(FORMAT);
const fromKey = (key) => DateTime.fromFormat(key, FORMAT, { zone: ZONE });

module.exports = { ZONE, FORMAT, now, todayKey, toKey, fromKey };
