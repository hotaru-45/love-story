var mongoose = require('mongoose');

const invitationSchema = new mongoose.Schema(
  {
    groom: { type: String, default: '' },
    bride: { type: String, default: '' },
    groom_family: { type: String, default: '' },
    bride_family: { type: String, default: '' },
    verse: { type: String, default: '' },
    date_text: { type: String, default: '' },
    lunar_text: { type: String, default: '' },
    place_text: { type: String, default: '' },
    closing: { type: String, default: '' },
  },
  { _id: false }
);

var schema = new mongoose.Schema(
  {
    key: { type: String, default: 'main', unique: true, description: 'chỉ có một bản ghi "main"' },
    question: { type: String, default: '', description: 'câu hỏi bí mật để vào trang' },
    answer_hash: { type: String, default: '', description: 'HMAC của đáp án đã chuẩn hoá, không lưu đáp án thô' },
    unlocked_ids: { type: [String], default: [], description: 'id tài khoản đã mở trang' },
    seeded: { type: Boolean, default: false, description: 'đã tạo các món nợ mặc định' },
    invitation: { type: invitationSchema, default: () => ({}), description: 'nội dung tấm thiệp cưới' },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
    versionKey: false,
  }
);
schema.set('description', 'Sổ "Anh nợ em": câu hỏi bí mật + tấm thiệp');

module.exports = schema;
