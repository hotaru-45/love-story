var mongoose = require('mongoose');

// Câu trả lời câu hỏi mỗi ngày: mỗi người mỗi ngày đúng 1 bản ghi.
var schema = new mongoose.Schema(
  {
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/, description: 'ngày theo giờ VN' },
    partner: { type: String, enum: ['male', 'female'], required: true, description: 'người trả lời' },
    user_id: { type: String, default: '', description: 'id tài khoản (Users)' },
    question: { type: String, default: '', description: 'chữ câu hỏi của ngày đó, lưu lúc trả lời lần đầu (danh sách câu hỏi có đổi thì sổ cũ vẫn đúng)' },
    answer: { type: String, default: '', maxlength: 500, description: 'câu trả lời' },
    guess: { type: String, default: '', maxlength: 500, description: 'lời đoán câu trả lời của người kia (viết trước khi người kia trả lời)' },
    guess_score: { type: String, enum: ['', 'right', 'close', 'wrong'], default: '', description: 'người bị đoán chấm: đúng / gần đúng / sai' },
    late: { type: Boolean, default: false, description: 'trả lời bù sau ngày đó (không tính điểm danh, không nối chuỗi)' },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
    versionKey: false,
  }
);
schema.index({ date: 1, partner: 1 }, { unique: true });
schema.set('description', 'Câu trả lời câu hỏi mỗi ngày');

module.exports = schema;
