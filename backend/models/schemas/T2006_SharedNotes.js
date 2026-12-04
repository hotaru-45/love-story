var mongoose = require('mongoose');

const NOTE_COLORS = ['rose', 'gold', 'lilac', 'mint', 'sky'];

var schema = new mongoose.Schema(
  {
    content: {
      type: String,
      default: '',
      maxlength: 1000,
      description: 'nội dung note',
    },
    color: {
      type: String,
      enum: NOTE_COLORS,
      default: 'rose',
      description: 'màu giấy note',
    },
    author_id: {
      type: String,
      default: '',
      description: 'id tài khoản viết note (Users)',
    },
    author_partner: {
      type: String,
      enum: ['', 'male', 'female'],
      default: '',
      description: 'người viết là nam / nữ',
    },
    author_name: {
      type: String,
      default: '',
      description: 'tên hiển thị người viết',
    },
    pinned: {
      type: Boolean,
      default: false,
      description: 'ghim lên đầu',
    },
    is_delete: {
      type: Boolean,
      default: false,
      description: 'xoá mềm (cho phép hoàn tác)',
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
schema.index({ is_delete: 1, pinned: -1, created_at: -1 });
schema.set('description', 'Note chung cả hai cùng xem');

schema.statics.COLORS = NOTE_COLORS;
module.exports = schema;
