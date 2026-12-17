var mongoose = require('mongoose');

var schema = new mongoose.Schema(
  {
    title: { type: String, default: '', maxlength: 80, description: 'tiêu đề thư' },
    content: { type: String, default: '', maxlength: 5000, description: 'nội dung thư' },
    author_id: { type: String, default: '', description: 'id người viết (Users)' },
    author_partner: { type: String, enum: ['male', 'female'], description: 'người viết là nam / nữ' },
    author_name: { type: String, default: '', description: 'tên hiển thị người viết' },
    voice: { type: String, default: '', description: 'file ghi âm kèm thư (UploadFiles id)' },
    open_at: { type: String, required: true, description: 'ngày được mở, yyyy-MM-dd giờ VN' },
    opened_notified: { type: Boolean, default: false, description: 'đã báo người nhận là thư đã mở' },
    read_by: { type: [String], default: [], description: 'partner đã đọc sau khi mở' },
    is_delete: { type: Boolean, default: false, description: 'xoá mềm' },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
    versionKey: false,
  }
);
schema.index({ is_delete: 1, open_at: 1 });
schema.set('description', 'Thư hẹn giờ: khoá tới ngày mở');

module.exports = schema;
