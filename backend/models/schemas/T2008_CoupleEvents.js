var mongoose = require('mongoose');

const KINDS = ['date', 'trip', 'birthday', 'anniversary', 'other'];
const REMIND_OPTIONS = [0, 1, 3, 7];

var schema = new mongoose.Schema(
  {
    title: { type: String, default: '', maxlength: 80, description: 'tên sự kiện' },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/, description: 'ngày, yyyy-MM-dd' },
    kind: { type: String, enum: KINDS, default: 'other', description: 'loại sự kiện' },
    repeat_yearly: { type: Boolean, default: false, description: 'lặp lại hằng năm' },
    remind_days_before: { type: Number, enum: REMIND_OPTIONS, default: 1, description: 'nhắc trước bao nhiêu ngày (0 = không)' },
    last_reminded_for: { type: String, default: '', description: 'khoá chống nhắc trùng gần nhất' },
    created_by: { type: String, default: '', description: 'id người tạo (Users)' },
    is_delete: { type: Boolean, default: false, description: 'xoá mềm' },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
    versionKey: false,
  }
);
schema.index({ is_delete: 1, date: 1 });
schema.set('description', 'Sự kiện đếm ngược của cặp đôi');
schema.statics.KINDS = KINDS;
schema.statics.REMIND_OPTIONS = REMIND_OPTIONS;

module.exports = schema;
