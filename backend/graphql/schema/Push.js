const auth = require('../auth');
const { composeResolvers } = require('@graphql-tools/resolvers-composition');
const { PushSubscriptions } = require('../../models');
const { getMemberOrThrow } = require('../utils/requirePartner');

function cleanEndpoint(e) {
  const s = String(e ?? '').trim();
  if (!/^https:\/\//.test(s) || s.length > 1000) throw new Error('Endpoint không hợp lệ');
  return s;
}

const resolvers = {
  Query: {
    Push_public_key: () => process.env.VAPID_PUBLIC_KEY || null,
  },
  Mutation: {
    // Upsert theo endpoint: máy này giờ thuộc về người đang đăng nhập.
    PushSubscription_save: async (parent, args, context) => {
      const me = await getMemberOrThrow(context);
      const endpoint = cleanEndpoint(args.endpoint);
      await PushSubscriptions(context.tenant).updateOne(
        { endpoint },
        {
          $set: {
            user_id: me._id,
            partner: me.partner,
            keys: { p256dh: String(args.p256dh).slice(0, 200), auth: String(args.auth).slice(0, 100) },
            user_agent: String(context.reqHeaders?.['user-agent'] || '').slice(0, 300),
          },
        },
        { upsert: true }
      );
      return true;
    },
    PushSubscription_remove: async (parent, args, context) => {
      await getMemberOrThrow(context);
      await PushSubscriptions(context.tenant).deleteOne({ endpoint: cleanEndpoint(args.endpoint) });
      return true;
    },
  },
};

const guard = [auth.check_tenant(), auth.authentication()];
const resolversComposition = {
  'Query.Push_public_key': guard,
  'Mutation.PushSubscription_save': guard,
  'Mutation.PushSubscription_remove': guard,
};

module.exports = composeResolvers(resolvers, resolversComposition);
