const { UploadFiles } = require('../../models');

// Nhiều field resolver (FILE_IMAGE của N chương, FILE_SRC của N ảnh gallery,
// FILE_HERO_BACKGROUND/FILE_FINAL_BACKGROUND của settings...) đều gọi hàm này
// trong cùng 1 lượt render `LoveStory_page` — nếu mỗi lần gọi tự query riêng
// thì N field ra N round-trip Mongo (N+1). Gom các id được yêu cầu trong cùng
// 1 tick (microtask) thành đúng 1 query `$in` duy nhất cho mỗi tenant.
const pendingBatches = new Map(); // tenant -> { ids: Set<string>, result: Promise<Map> }

function getBatch(tenant) {
  let batch = pendingBatches.get(tenant);
  if (batch) return batch;

  const ids = new Set();
  const result = new Promise((resolve, reject) => {
    queueMicrotask(async () => {
      pendingBatches.delete(tenant);
      if (ids.size === 0) return resolve(new Map());
      try {
        const docs = await UploadFiles(tenant)
          .find({ _id: { $in: [...ids] } })
          .lean();
        resolve(new Map(docs.map((doc) => [String(doc._id), doc])));
      } catch (err) {
        // Không reject thì mọi field đang chờ batch này sẽ treo vĩnh viễn.
        reject(err);
      }
    });
  });

  batch = { ids, result };
  pendingBatches.set(tenant, batch);
  return batch;
}

// Trả về UploadFiles doc { _id, FILE, FILE_NAME, FILE_TYPE } từ 1 id lưu trong field kiểu avatar/image/src.
async function resolveUploadFile(tenant, fileId) {
  if (!fileId) return null;
  const batch = getBatch(tenant);
  batch.ids.add(String(fileId));
  const docsById = await batch.result;
  return docsById.get(String(fileId)) || null;
}

module.exports = { resolveUploadFile };
