const { StoryChapters } = require('../../models');

// sort_order kế tiếp cho chương mới (đặt cuối danh sách).
async function nextSortOrder(tenant) {
  const last = await StoryChapters(tenant).findOne({ is_delete: { $ne: true } }).sort({ sort_order: -1 }).lean();
  return (last?.sort_order ?? -1) + 1;
}

module.exports = { nextSortOrder };
