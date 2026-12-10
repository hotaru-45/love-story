var mongoose = require('mongoose');
const { DEBT_ICONS, TITLE_MAX, BODY_MAX } = require('../../graphql/utils/debtBook');

var schema = new mongoose.Schema(
  {
    author_id: { type: String, default: '', description: 'id người viết (Users)' },
    author_partner: { type: String, enum: ['male', 'female'], required: true, description: 'người viết; trang chỉ hiển thị và cho ghi phía male (Anh nợ em)' },
    author_name: { type: String, default: '', description: 'tên hiển thị người viết' },
    title: { type: String, default: '', maxlength: TITLE_MAX, description: 'món nợ, vd. "một đám cưới"' },
    body: { type: String, default: '', maxlength: BODY_MAX, description: 'vài dòng kể' },
    icon: { type: String, enum: DEBT_ICONS, default: 'other', description: 'biểu tượng' },
    sort_order: { type: Number, default: 0, description: 'thứ tự' },
    is_delete: { type: Boolean, default: false, description: 'xoá mềm' },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
    versionKey: false,
  }
);
schema.index({ is_delete: 1, author_partner: 1, sort_order: 1 });
schema.set('description', 'Anh nợ em: những thứ không bao giờ trao được');

module.exports = schema;
