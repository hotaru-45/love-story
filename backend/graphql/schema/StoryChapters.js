const auth = require('../auth');
const { memberOnly } = require('../utils/requirePartner');
const { composeResolvers } = require('@graphql-tools/resolvers-composition');
const { StoryChapters } = require('../../models');
const { resolveUploadFile } = require('../utils/resolveUploadFile');
const { nextSortOrder } = require('../utils/storyChapters');
const { cleanPlace } = require('../utils/place');

// Chuẩn hoá input chương: voice kéo theo cờ has_voice_note (có file = có ghi âm),
// nơi chốn qua cleanPlace (clear_place không lưu vào DB).
function withVoiceFlag(args) {
    const { place_name, lat, lng, clear_place, ...rest } = args;
    const out = { ...rest, ...cleanPlace({ place_name, lat, lng, clear_place }) };
    if (args.voice === undefined || args.voice === null) return out;
    const voice = String(args.voice).trim();
    return { ...out, voice, has_voice_note: Boolean(voice) };
}

const resolvers = {
    Query: {
        Story_chapters: async (parent, args, context) => {
            return StoryChapters(context.tenant)
                .find({ is_delete: { $ne: true } })
                .sort({ sort_order: 1 })
                .lean();
        },
    },

    Mutation: {
        StoryChapter_create: async (parent, args, context) => {
            const Model = StoryChapters(context.tenant);
            const sort_order = args.sort_order ?? (await nextSortOrder(context.tenant));
            const data = new Model({ ...withVoiceFlag(args), sort_order });
            await data.save();
            return data.toObject();
        },

        StoryChapter_update: async (parent, args, context) => {
            const Model = StoryChapters(context.tenant);
            const result = await Model.findByIdAndUpdate(args._id, withVoiceFlag(args), { returnDocument: 'after' }).lean();
            if (!result) throw new Error('Update failed');
            return result;
        },

        StoryChapter_delete: async (parent, args, context) => {
            const result = await StoryChapters(context.tenant)
                .findByIdAndUpdate(args._id, { is_delete: true }, { returnDocument: 'after' })
                .lean();
            if (!result) throw new Error('Delete failed');
            return true;
        },
    },

    StoryChapter: {
        FILE_IMAGE: (parent, args, context) => resolveUploadFile(context.tenant, parent.image),
        FILE_VOICE: (parent, args, context) => resolveUploadFile(context.tenant, parent.voice),
    },
};

const resolversComposition = {
    'Query.Story_chapters': [auth.check_tenant(), auth.authentication()],
    'Mutation.StoryChapter_create': [auth.check_tenant(), auth.authentication(), memberOnly()],
    'Mutation.StoryChapter_update': [auth.check_tenant(), auth.authentication(), memberOnly()],
    'Mutation.StoryChapter_delete': [auth.check_tenant(), auth.authentication(), memberOnly()],
};

module.exports = composeResolvers(resolvers, resolversComposition);
