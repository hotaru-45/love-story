// Mở các file .lsbak tải từ mail sao lưu.
//   BACKUP_PASSPHRASE="..." node tools/restoreBackup.js <thư-mục-chứa-lsbak> <thư-mục-xuất>
// Thêm URI Mongo ở cuối để nạp bản dữ liệu mới nhất vào database TRỐNG:
//   ... node tools/restoreBackup.js <vào> <ra> "mongodb://127.0.0.1:27017" [tiền-tố=nexora]
// Từ chối nếu database đích đã có dữ liệu — công cụ này không bao giờ ghi đè.
const fs = require('fs');
const path = require('path');
const { mongo } = require('mongoose');
const { decrypt } = require('../utils/backupCrypto');

const { EJSON } = mongo.BSON;

async function restoreTo(uri, prefix, dump) {
  const client = await new mongo.MongoClient(uri).connect();
  try {
    const company = (dump.master.companies || [])[0];
    if (!company?.id_tenant) throw new Error('Bản sao lưu thiếu thông tin tenant');
    const targets = [
      [client.db(`${prefix}_${company.id_tenant}`), dump.tenant],
      [client.db(`${prefix}_master`), dump.master],
    ];
    for (const [db] of targets) {
      if ((await db.listCollections().toArray()).length) throw new Error(`Database ${db.databaseName} không trống, dừng lại`);
    }
    for (const [db, cols] of targets) {
      for (const [name, docs] of Object.entries(cols)) if (docs.length) await db.collection(name).insertMany(docs);
    }
  } finally {
    await client.close();
  }
}

async function main([inDir, outDir, uri, prefix = 'nexora']) {
  const passphrase = process.env.BACKUP_PASSPHRASE;
  if (!inDir || !outDir || !passphrase) throw new Error('Cần: BACKUP_PASSPHRASE, thư mục vào, thư mục ra');
  const names = fs.readdirSync(inDir).filter((f) => f.endsWith('.lsbak')).sort();
  if (!names.length) throw new Error('Không thấy file .lsbak nào');
  fs.mkdirSync(path.join(outDir, 'files'), { recursive: true });
  let latest = null;
  for (const name of names) {
    const data = decrypt(fs.readFileSync(path.join(inDir, name)), passphrase);
    if (name.endsWith('.data.lsbak')) {
      latest = data;
      fs.writeFileSync(path.join(outDir, name.replace('.data.lsbak', '.json')), data);
    } else fs.writeFileSync(path.join(outDir, 'files', name.replace(/\.lsbak$/, '')), data);
  }
  console.log(`Đã mở ${names.length} file vào ${outDir}`);
  if (uri) {
    if (!latest) throw new Error('Không có bản dữ liệu (.data.lsbak) để nạp');
    await restoreTo(uri, prefix, EJSON.parse(latest.toString(), { relaxed: false }));
    console.log('Đã nạp dữ liệu vào database');
  }
}

if (require.main === module) {
  main(process.argv.slice(2)).catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}

module.exports = { main };
