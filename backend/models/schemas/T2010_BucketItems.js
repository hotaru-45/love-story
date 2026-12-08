var mongoose = require('mongoose');
const { BUCKET_CATEGORIES } = require('../../graphql/utils/bucket');

var schema = new mongoose.Schema(
  {
    title: { type: String, default: '', maxlength: 120, description: 'điều muốn làm' },
    category: { type: String, enum: BUCKET_CATEGORIES, default: 'other', description: 'loại' },
    created_by: { type: String, default: '', description: 'id người thêm (Users)' },
    done: { type: Boolean, default: false, description: 'đã làm' },
    done_at: { type: String, default: '', description: 'ngày làm xong, yyyy-MM-dd' },
    done_photo: { type: String, default: '', description: 'ảnh khi làm xong (UploadFiles id)' },
    done_note: { type: String, default: '', maxlength: 500, description: 'ghi chú khi làm xong' },
    chapter_id: { type: String, default: '', description: 'chương kỷ niệm được tạo (StoryChapters id)' },
    sort_order: { type: Number, default: 0, description: 'thứ tự' },
    is_delete: { type: Boolean, default: false, description: 'xoá mềm' },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
    versionKey: false,
  }
);
schema.index({ is_delete: 1, done: 1, sort_order: 1 });
schema.set('description', 'Những điều muốn làm cùng nhau');

module.exports = schema;
