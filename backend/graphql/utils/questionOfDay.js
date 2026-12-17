const QUESTIONS = require('../../data/dailyQuestions');
const { questionFor } = require('./dailyQuestion');

// Câu hỏi đã chốt của một ngày. Lần đầu có người cần câu của ngày đó, câu được
// tính theo danh sách hiện tại rồi LƯU LẠI; về sau thêm/bớt câu trong danh sách
// cũng không làm đổi câu của ngày đã chốt.
// Model: model mongoose `DailyQuestionDays` của tenant (findOne().lean(), create()).
// create: false → chỉ đọc (dùng cho ngày đã qua, không ghi thêm bản ghi).
async function pinnedQuestion(Model, date, list = QUESTIONS, { create = true } = {}) {
  const computed = questionFor(date, list);
  if (!computed) return null;
  const found = await Model.findOne({ date }).lean();
  if (found) return { index: found.index, q: found.q };
  if (!create) return computed;
  try {
    await Model.create({ date, index: computed.index, q: computed.q });
    return computed;
  } catch (err) {
    // Request khác vừa chốt trước (unique theo date) → dùng câu đã được lưu.
    if (err?.code !== 11000) throw err;
    const pinned = await Model.findOne({ date }).lean();
    return pinned ? { index: pinned.index, q: pinned.q } : computed;
  }
}

module.exports = { pinnedQuestion };
