const auth = require('../auth');
const { composeResolvers } = require('@graphql-tools/resolvers-composition');
const { Pings } = require('../../models');
const { todayKey } = require('../utils/coupleDate');
const { getCurrentMember } = require('../utils/coupleMember');
const { getMemberOrThrow, otherPartner } = require('../utils/requirePartner');
const { getOrCreateSettings } = require('../utils/loveStorySettings');
const { cleanKind, checkPingLimit, pingCopy, summarizePings } = require('../utils/ping');
const { notifyPartner, siteUrl } = require('../../services/notify');

const EMPTY = { sent_today: summarizePings([]), received_today: summarizePings([]), unseen: 0, last_received_at: null };

async function statusFor(tenant, me) {
  if (!me?.partner) return EMPTY;
  const date = todayKey();
  const Model = Pings(tenant);
  const [sent, received, unseen, last] = await Promise.all([
    Model.find({ from_partner: me.partner, date }).select({ kind: 1, _id: 0 }).lean(),
    Model.find({ to_partner: me.partner, date }).select({ kind: 1, _id: 0 }).lean(),
    Model.countDocuments({ to_partner: me.partner, seen: false }),
    Model.findOne({ to_partner: me.partner }).sort({ created_at: -1 }).select({ created_at: 1 }).lean(),
  ]);
  return {
    sent_today: summarizePings(sent),
    received_today: summarizePings(received),
    unseen,
    last_received_at: last?.created_at ? new Date(last.created_at).toISOString() : null,
  };
}

const resolvers = {
  Query: {
    Ping_status: async (parent, args, context) => {
      const me = await getCurrentMember(context);
      if (!me) throw new Error('You are not authenticated!');
      return statusFor(context.tenant, me);
    },
  },

  Mutation: {
    Ping_send: async (parent, args, context) => {
      const me = await getMemberOrThrow(context);
      const kind = cleanKind(args.kind);
      const tenant = context.tenant;
      const date = todayKey();
      const Model = Pings(tenant);
      const [last, countToday] = await Promise.all([
        Model.findOne({ from_partner: me.partner }).sort({ created_at: -1 }).select({ created_at: 1 }).lean(),
        Model.countDocuments({ from_partner: me.partner, date }),
      ]);
      const reason = checkPingLimit(last?.created_at, countToday, new Date());
      if (reason) throw new Error(reason);
      const to = otherPartner(me.partner);
      await Model.create({ from_partner: me.partner, to_partner: to, kind, date });

      // Push ở nền: không chờ, không làm hỏng request.
      getOrCreateSettings(tenant)
        .then((s) => {
          const name = (me.partner === 'male' ? s.couple_person1 : s.couple_person2) || me.full_name;
          return notifyPartner(tenant, to, { push: { ...pingCopy(kind, name), tag: 'ping', url: siteUrl('#ping') } });
        })
        .catch(() => {});

      return statusFor(tenant, me);
    },

    Ping_mark_seen: async (parent, args, context) => {
      const me = await getCurrentMember(context);
      if (!me) throw new Error('You are not authenticated!');
      if (me.partner) await Pings(context.tenant).updateMany({ to_partner: me.partner, seen: false }, { seen: true });
      return statusFor(context.tenant, me);
    },
  },
};

const guard = [auth.check_tenant(), auth.authentication()];
const resolversComposition = {
  'Query.Ping_status': guard,
  'Mutation.Ping_send': guard,
  'Mutation.Ping_mark_seen': guard,
};

module.exports = composeResolvers(resolvers, resolversComposition);
