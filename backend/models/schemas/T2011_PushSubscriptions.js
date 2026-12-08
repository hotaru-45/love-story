var mongoose = require('mongoose');

var schema = new mongoose.Schema(
  {
    user_id: { type: String, default: '', description: 'id tài khoản (Users)' },
    partner: { type: String, enum: ['male', 'female'], required: true, description: 'người nhận' },
    endpoint: { type: String, required: true, description: 'endpoint Web Push của trình duyệt' },
    keys: {
      p256dh: { type: String, default: '' },
      auth: { type: String, default: '' },
    },
    user_agent: { type: String, default: '', description: 'trình duyệt đăng ký' },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
    versionKey: false,
  }
);
schema.index({ endpoint: 1 }, { unique: true });
schema.index({ partner: 1 });
schema.set('description', 'Đăng ký nhận thông báo đẩy');

module.exports = schema;
