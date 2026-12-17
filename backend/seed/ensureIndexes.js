// autoIndex tắt ở production → mọi collection T2xxx của cặp đôi tự tạo index
// lúc khởi động. Lỗi (vd. dữ liệu trùng cũ) chỉ ghi log, không chặn server.
const logger = require('../logger');

const MODEL_NAMES = ['CheckIns', 'SharedNotes', 'TimeCapsules', 'DailyAnswers', 'CoupleEvents', 'BucketItems', 'PushSubscriptions', 'DebtItems', 'DebtBook', 'Pings', 'DailyQuestionDays'];

async function ensureIndexes(tenant) {
  const models = require('../models');
  await Promise.all(
    MODEL_NAMES.map((name) =>
      models[name](tenant)
        .createIndexes()
        .catch((err) => logger.error(`${name} index: ${err.message}`))
    )
  );
}

module.exports = { ensureIndexes, MODEL_NAMES };
