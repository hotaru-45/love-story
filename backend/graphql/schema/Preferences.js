const auth = require('../auth');
const { composeResolvers } = require('@graphql-tools/resolvers-composition');
const { Users } = require('../../models');
const { getCurrentMember } = require('../utils/coupleMember');
const { getMemberOrThrow } = require('../utils/requirePartner');
const { cleanPreferences } = require('../utils/preferences');

const resolvers = {
  Query: {
    Preferences_mine: async (parent, args, context) => {
      const me = await getCurrentMember(context);
      if (!me) throw new Error('You are not authenticated!');
      const user = await Users(context.tenant).findById(me._id).select({ preferences: 1 }).lean();
      return { can_save: Boolean(me.partner), values: user?.preferences || null };
    },
  },

  Mutation: {
    Preferences_save: async (parent, args, context) => {
      const me = await getMemberOrThrow(context);
      const change = Object.fromEntries(Object.entries(cleanPreferences(args)).map(([key, value]) => [`preferences.${key}`, value]));
      const user = await Users(context.tenant)
        .findByIdAndUpdate(me._id, { $set: change }, { returnDocument: 'after' })
        .select({ preferences: 1 })
        .lean();
      return { can_save: true, values: user?.preferences || null };
    },
  },
};

const guard = [auth.check_tenant(), auth.authentication()];

module.exports = composeResolvers(resolvers, {
  'Query.Preferences_mine': guard,
  'Mutation.Preferences_save': guard,
});
