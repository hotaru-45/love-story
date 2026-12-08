var mongoose = require('mongoose');
const { MOODS } = require('../../graphql/utils/moods');

// Mỗi người mỗi ngày đúng 1 bản ghi. Ngày "đủ" = có cả bản ghi male lẫn female.
var schema = new mongoose.Schema(
  {
    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
      description: 'ngày điểm danh theo giờ Việt Nam, dạng YYYY-MM-DD',
    },
    partner: {
      type: String,
      enum: ['male', 'female'],
      required: true,
      description: 'ai điểm danh: male (nam) / female (nữ)',
    },
    user_id: {
      type: String,
      default: '',
      description: 'id tài khoản đã điểm danh (Users)',
    },
    is_auto: {
      type: Boolean,
      default: false,
      description: 'do hệ thống tự điểm danh (tài khoản bật auto_check_in)',
    },
    mood: {
      type: String,
      enum: MOODS,
      default: '',
      description: 'cảm xúc hôm đó (rỗng = chưa chọn)',
    },
    is_seed: {
      type: Boolean,
      default: false,
      description: 'bản ghi điền sẵn (seed), không phải người dùng bấm',
    },
  },
  {
    timestamps: {
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    },
    versionKey: false,
  }
);
schema.index({ date: 1, partner: 1 }, { unique: true });
schema.set('description', 'Điểm danh hằng ngày của hai người');

module.exports = schema;
