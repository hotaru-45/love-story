const auth = require('../auth');
const { composeResolvers } = require('@graphql-tools/resolvers-composition');
const { BucketItems, StoryChapters } = require('../../models');
const { todayKey, fromKey } = require('../utils/coupleDate');
const { getMemberOrThrow } = require('../utils/requirePartner');
const { resolveUploadFile } = require('../utils/resolveUploadFile');
const { nextSortOrder } = require('../utils/storyChapters');
const { publicChapterId, BUCKET_CATEGORIES, cleanBucketTitle, cleanBucketNote, chapterFromBucket } = require('../utils/bucket');

const KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
const toIso = (v) => (v ? new Date(v).toISOString() : null);

function cleanCategory(c) {
  if (c === undefined || c === null || c === '') return undefined;
  if (!BUCKET_CATEGORIES.includes(c)) throw new Error('Loại không hợp lệ');
  return c;
}

function cleanDoneAt(d) {
  if (!d) return todayKey();
  if (!KEY_RE.test(d) || !fromKey(d).isValid) throw new Error('Ngày không hợp lệ');
  if (d > todayKey()) throw new Error('Ngày làm xong không thể ở tương lai');
  return d;
}

async function findItem(tenant, id) {
  const doc = await BucketItems(tenant).findOne({ _id: id, is_delete: { $ne: true } }).lean();
  if (!doc) throw new Error('Không tìm thấy điều muốn làm');
  return doc;
}

const resolvers = {
  BucketItem: {
    FILE_PHOTO: (parent, args, context) => (parent.done_photo ? resolveUploadFile(context.tenant, parent.done_photo) : null),
    created_at: (parent) => toIso(parent.created_at),
    chapter_id: (parent) => publicChapterId(parent.chapter_id),
  },

  Query: {
    Bucket_items: async (parent, args, context) => {
      const items = await BucketItems(context.tenant)
        .find({ is_delete: { $ne: true } })
        .sort({ done: 1, sort_order: 1, created_at: 1 })
        .limit(500)
        .lean();
      return { items, total: items.length, done_count: items.filter((i) => i.done).length };
    },
  },

  Mutation: {
    BucketItem_create: async (parent, args, context) => {
      const me = await getMemberOrThrow(context);
      const Model = BucketItems(context.tenant);
      const last = await Model.findOne({ is_delete: { $ne: true } }).sort({ sort_order: -1 }).lean();
      const doc = await new Model({
        title: cleanBucketTitle(args.title),
        category: cleanCategory(args.category) || 'other',
        created_by: me._id,
        sort_order: (last?.sort_order ?? -1) + 1,
      }).save();
      return doc.toObject();
    },

    BucketItem_update: async (parent, args, context) => {
      await getMemberOrThrow(context);
      const update = {};
      if (args.title != null) update.title = cleanBucketTitle(args.title);
      if (args.category != null) update.category = cleanCategory(args.category);
      const doc = await BucketItems(context.tenant)
        .findOneAndUpdate({ _id: args._id, is_delete: { $ne: true } }, update, { returnDocument: 'after' })
        .lean();
      if (!doc) throw new Error('Không tìm thấy điều muốn làm');
      return doc;
    },

    BucketItem_delete: async (parent, args, context) => {
      await getMemberOrThrow(context);
      const r = await BucketItems(context.tenant).updateOne({ _id: args._id, is_delete: { $ne: true } }, { is_delete: true });
      if (!r.matchedCount) throw new Error('Không tìm thấy điều muốn làm');
      return true;
    },

    // Đánh dấu đã làm; make_chapter → tạo luôn một chương kỷ niệm (chỉ một lần).
    BucketItem_complete: async (parent, args, context) => {
      await getMemberOrThrow(context);
      const tenant = context.tenant;
      const item = await findItem(tenant, args._id);
      const done_at = cleanDoneAt(args.done_at);
      const note = cleanBucketNote(args.note);
      const photo = String(args.photo ?? '').trim();
      let chapter = null;
      let chapter_id = item.chapter_id || '';
      if (args.make_chapter && !chapter_id) {
        // Nhận phần atomic: bấm 2 lần / cả hai cùng bấm thì chỉ 1 request được tạo chương.
        const claimed = await BucketItems(tenant).updateOne(
          { _id: item._id, chapter_id: { $in: ['', null] } },
          { chapter_id: 'pending' }
        );
        if (claimed.modifiedCount === 1) {
          try {
            const Chapter = StoryChapters(tenant);
            const saved = await new Chapter({
              ...chapterFromBucket(item, { done_at, note, photo }),
              sort_order: await nextSortOrder(tenant),
            }).save();
            chapter = saved.toObject();
            chapter_id = String(saved._id);
          } catch (err) {
            await BucketItems(tenant).updateOne({ _id: item._id, chapter_id: 'pending' }, { chapter_id: '' });
            throw err;
          }
        }
      }
      const updated = await BucketItems(tenant)
        .findOneAndUpdate(
          { _id: item._id },
          // chapter_id chỉ ghi khi chính request này tạo chương (không đè của request khác).
          { done: true, done_at, done_note: note, done_photo: photo, ...(chapter ? { chapter_id } : {}) },
          { returnDocument: 'after' }
        )
        .lean();
      return { item: updated, chapter };
    },

    // Bỏ đánh dấu: giữ chương đã tạo (và chapter_id) để không mất kỷ niệm.
    BucketItem_uncomplete: async (parent, args, context) => {
      await getMemberOrThrow(context);
      const doc = await BucketItems(context.tenant)
        .findOneAndUpdate(
          { _id: args._id, is_delete: { $ne: true } },
          { done: false, done_at: '', done_note: '', done_photo: '' },
          { returnDocument: 'after' }
        )
        .lean();
      if (!doc) throw new Error('Không tìm thấy điều muốn làm');
      return doc;
    },
  },
};

const guard = [auth.check_tenant(), auth.authentication()];
const resolversComposition = {
  'Query.Bucket_items': guard,
  'Mutation.BucketItem_create': guard,
  'Mutation.BucketItem_update': guard,
  'Mutation.BucketItem_delete': guard,
  'Mutation.BucketItem_complete': guard,
  'Mutation.BucketItem_uncomplete': guard,
};

module.exports = composeResolvers(resolvers, resolversComposition);
