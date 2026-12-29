// Chạy một lần: tách lời đáp đã viết nối trong `body` của sổ nợ sang trường `reply`.
//   node seed/splitDebtReplies.js                                  xem trước, không ghi
//   node seed/splitDebtReplies.js --env=MONGODB_PROD_URL --apply   ghi thật
// Không làm mất chữ: body nguyên văn được giữ ở `body_before_split`, và món nào
// đã có `reply` thì bỏ qua. Chạy lại nhiều lần vẫn an toàn.
require('dotenv').config({ path: require('path').join(__dirname, '../.env'), quiet: true });
const mongoose = require('mongoose');
const { splitLegacyBody, REPLY_MAX } = require('../graphql/utils/debtBook');

const arg = (name, fallback) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] || fallback;
const APPLY = process.argv.includes('--apply');

async function run() {
  const url = process.env[arg('env', 'MONGODB_DATA_URL')];
  if (!url) throw new Error('Không thấy chuỗi kết nối trong .env');
  const conn = await mongoose.createConnection(url, { autoIndex: false, serverSelectionTimeoutMS: 15000 }).asPromise();
  try {
    const db = conn.useDb(arg('db', 'nexora_lovestory')).db;
    const items = db.collection('debt-items');
    const her = await db.collection('users').findOne({ partner: 'female', is_delete: { $ne: true } });
    if (!her) throw new Error('Không tìm thấy tài khoản nữ');

    const count = { split: 0, skipped: 0 };
    for (const doc of await items.find({ is_delete: { $ne: true } }).sort({ sort_order: 1 }).toArray()) {
      const parts = splitLegacyBody(doc.body);
      const problem = !parts
        ? 'không có lời đáp tách được'
        : doc.reply
          ? 'đã có lời đáp riêng, cần xem tay'
          : parts.reply.length > REPLY_MAX
            ? 'lời đáp quá dài, cần xem tay'
            : '';
      if (problem) {
        count.skipped += 1;
        console.log(`Số ${doc.sort_order}: bỏ qua (${problem})`);
        continue;
      }
      if (APPLY) {
        // Lọc theo body cũ và reply rỗng: có người vừa sửa thì không ghi đè.
        const res = await items.updateOne(
          { _id: doc._id, body: doc.body, reply: { $in: [null, ''] } },
          {
            $set: {
              body: parts.body,
              reply: parts.reply,
              reply_name: her.full_name || her.username,
              reply_at: doc.updated_at || new Date(),
              body_before_split: doc.body,
            },
          }
        );
        if (!res.modifiedCount) {
          count.skipped += 1;
          console.log(`Số ${doc.sort_order}: bỏ qua (vừa có người sửa, hãy chạy lại)`);
          continue;
        }
      }
      count.split += 1;
      console.log(`Số ${doc.sort_order}: lời anh ${parts.body.length} ký tự, lời em ${parts.reply.length} ký tự`);
    }
    console.log(`${APPLY ? 'Đã tách' : 'Xem trước, sẽ tách'} ${count.split} món, bỏ qua ${count.skipped}.`);
  } finally {
    await conn.close();
  }
}

run().catch((err) => {
  console.error(err.message.replace(/\/\/[^@/]*@/g, '//***@'));
  process.exitCode = 1;
});
