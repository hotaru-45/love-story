var mongoose = require('mongoose');
const { PING_KINDS } = require('../../graphql/utils/ping');

// Một cái chạm (ôm/hôn/nhớ/ngủ ngon) gửi cho người kia.
var schema = new mongoose.Schema(
  {
    from_partner: { type: String, enum: ['male', 'female'], required: true, description: 'người gửi' },
    to_partner: { type: String, enum: ['male', 'female'], required: true, description: 'người nhận' },
    kind: { type: String, enum: PING_KINDS, required: true, description: 'loại cái chạm' },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/, description: 'ngày theo giờ VN' },
    seen: { type: Boolean, default: false, description: 'người nhận đã thấy trên web' },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
    versionKey: false,
  }
);
schema.index({ to_partner: 1, date: 1 });
schema.index({ from_partner: 1, created_at: -1 });
schema.set('description', 'Cái chạm gửi cho người kia');

module.exports = schema;
