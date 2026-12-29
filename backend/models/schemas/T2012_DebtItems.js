var mongoose = require('mongoose');
const { DEBT_ICONS, TITLE_MAX, BODY_MAX, REPLY_MAX } = require('../../graphql/utils/debtBook');

var schema = new mongoose.Schema(
  {
    author_id: { type: String, default: '', description: 'id người viết (Users)' },
    author_partner: { type: String, enum: ['male', 'female'], required: true, description: 'người viết; trang chỉ hiển thị và cho ghi phía male (Anh nợ em)' },
    author_name: { type: String, default: '', description: 'tên hiển thị người viết' },
    title: { type: String, default: '', maxlength: TITLE_MAX, description: 'món nợ, vd. "một đám cưới"' },
    body: { type: String, default: '', maxlength: BODY_MAX, description: 'vài dòng kể' },
    reply: { type: String, default: '', maxlength: REPLY_MAX, description: 'lời em viết lại dưới món nợ; chỉ tài khoản nữ ghi' },
    reply_name: { type: String, default: '', description: 'tên hiển thị người viết lời đáp' },
    reply_at: { type: Date, default: null, description: 'lần cuối viết lời đáp' },
    reply_history: { type: [{ _id: false, reply: String, by: String, at: Date }], default: undefined, description: 'các bản lời đáp trước khi bị sửa/xoá, để không mất chữ' },
    body_before_split: { type: String, description: 'body nguyên văn trước khi tách lời đáp (seed/splitDebtReplies.js)' },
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
