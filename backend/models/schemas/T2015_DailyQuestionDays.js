var mongoose = require('mongoose');

// Câu hỏi đã chốt cho từng ngày: thêm/bớt câu trong data/dailyQuestions.js
// không làm đổi câu của ngày đã có người mở.
var schema = new mongoose.Schema(
  {
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/, description: 'ngày theo giờ VN' },
    index: { type: Number, required: true, description: 'vị trí câu trong danh sách lúc chốt' },
    q: { type: String, required: true, description: 'chữ câu hỏi đã chốt' },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
    versionKey: false,
  }
);
schema.index({ date: 1 }, { unique: true });
schema.set('description', 'Câu hỏi mỗi ngày đã chốt theo ngày');

module.exports = schema;
