const auth = require('../auth');
const { memberOnly } = require('../utils/requirePartner');
const { composeResolvers } = require('@graphql-tools/resolvers-composition');
const { SharedNotes } = require('../../models');
const NoteSchema = require('../../models/schemas/T2006_SharedNotes');
const { getCurrentMember } = require('../utils/coupleMember');
const { notifyNewNote } = require('../../services/noteNotify');

const MAX_LENGTH = 1000;
const COLORS = NoteSchema.statics.COLORS;

function cleanContent(content) {
  const text = String(content ?? '').trim();
  if (!text) throw new Error('Note không được để trống');
  if (text.length > MAX_LENGTH) throw new Error(`Note tối đa ${MAX_LENGTH} ký tự`);
  return text;
}

function cleanColor(color) {
  return COLORS.includes(color) ? color : undefined;
}

// Ai cũng xem/ghim được; chỉ người viết mới được sửa hoặc xoá note của mình.
async function findOwnNote(context, id, { includeDeleted = false } = {}) {
  const me = await getCurrentMember(context);
  if (!me) throw new Error('You are not authenticated!');
  const filter = includeDeleted ? { _id: id } : { _id: id, is_delete: { $ne: true } };
  const note = await SharedNotes(context.tenant).findOne(filter).lean();
  if (!note) throw new Error('Không tìm thấy note');
  if (note.author_id !== me._id) throw new Error('Chỉ người viết mới được sửa hoặc xoá note này');
  return note;
}

const toIso = (value) => (value ? new Date(value).toISOString() : null);

const resolvers = {
  SharedNote: {
    created_at: (note) => toIso(note.created_at),
    updated_at: (note) => toIso(note.updated_at),
  },

  Query: {
    Shared_notes: (parent, args, context) =>
      SharedNotes(context.tenant)
        .find({ is_delete: { $ne: true } })
        .sort({ pinned: -1, created_at: -1 })
        .limit(300)
        .lean(),
  },

  Mutation: {
    SharedNote_create: async (parent, args, context) => {
      const me = await getCurrentMember(context);
      if (!me) throw new Error('You are not authenticated!');
      const Model = SharedNotes(context.tenant);
      const doc = await new Model({
        content: cleanContent(args.content),
        color: cleanColor(args.color) || 'rose',
        author_id: me._id,
        author_partner: me.partner,
        author_name: me.full_name || me.username,
      }).save();
      notifyNewNote({ tenant: context.tenant, author: me, content: doc.content });
      return doc.toObject();
    },

    SharedNote_update: async (parent, args, context) => {
      await findOwnNote(context, args._id);
      const update = {};
      if (args.content !== undefined) update.content = cleanContent(args.content);
      const color = cleanColor(args.color);
      if (color) update.color = color;
      return SharedNotes(context.tenant).findByIdAndUpdate(args._id, update, { returnDocument: 'after' }).lean();
    },

    SharedNote_pin: async (parent, args, context) => {
      const result = await SharedNotes(context.tenant)
        .findOneAndUpdate(
          { _id: args._id, is_delete: { $ne: true } },
          { pinned: Boolean(args.pinned) },
          { returnDocument: 'after', timestamps: false }
        )
        .lean();
      if (!result) throw new Error('Không tìm thấy note');
      return result;
    },

    SharedNote_delete: async (parent, args, context) => {
      await findOwnNote(context, args._id);
      await SharedNotes(context.tenant).updateOne({ _id: args._id }, { is_delete: true }, { timestamps: false });
      return true;
    },

    SharedNote_restore: async (parent, args, context) => {
      await findOwnNote(context, args._id, { includeDeleted: true });
      return SharedNotes(context.tenant)
        .findByIdAndUpdate(args._id, { is_delete: false }, { returnDocument: 'after', timestamps: false })
        .lean();
    },
  },
};

const guard = [auth.check_tenant(), auth.authentication()];
const writeGuard = [...guard, memberOnly()];
const resolversComposition = {
  'Query.Shared_notes': guard,
  'Mutation.SharedNote_create': writeGuard,
  'Mutation.SharedNote_update': writeGuard,
  'Mutation.SharedNote_pin': writeGuard,
  'Mutation.SharedNote_delete': writeGuard,
  'Mutation.SharedNote_restore': writeGuard,
};

module.exports = composeResolvers(resolvers, resolversComposition);
