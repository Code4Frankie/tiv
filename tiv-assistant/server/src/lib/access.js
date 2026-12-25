import Subscription from '../models/Subscription.js';
import DailyUsage from '../models/DailyUsage.js';
import ActorUsage from '../models/ActorUsage.js';

const VISITOR_RE = /^[A-Za-z0-9-]{16,64}$/;
export const visitorIdOf = (req) => {
  const v = req.get('x-visitor-id') || '';
  return VISITOR_RE.test(v) ? v : null;
};

const num = (key, fallback) => {
  const n = Number(process.env[key]);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};

// Subscriptions are built but switched off. Set SUBSCRIPTIONS_ENABLED=1 on the server to turn them on.
export const subscriptionsEnabled = () => process.env.SUBSCRIPTIONS_ENABLED === '1';

export const settings = () => ({
  // Passing visitors (no account): a little use, then a prompt to sign up free.
  visitor: { messages: num('VISITOR_DAILY_MESSAGES', 8), ai: num('VISITOR_DAILY_AI', 2), dict: num('VISITOR_DICT_RESULTS', 3) },
  // Signed-up members: much more of the dictionary and WASEM.
  member: { messages: num('MEMBER_DAILY_MESSAGES', 60), ai: num('MEMBER_DAILY_AI', 15), dict: num('MEMBER_DICT_RESULTS', 8) },
  freeDaily: num('FREE_DAILY_AI_LIMIT', 100), // WASEM answers for everyone without a pass, per day (protects your API spending)
  priceNgn: num('PASS_PRICE_NGN', 400),       // only used when subscriptions are on
  passDays: num('PASS_DAYS', 30),
});

const today = () => new Date().toISOString().slice(0, 10);

export const actorKey = (visitorId, user) => (user ? `user:${user._id}` : visitorId ? `visitor:${visitorId}` : null);

// user is req.user (or null). Returns the tier, today's limits and what is left.
export async function getAccess(visitorId, user = null) {
  const key = actorKey(visitorId, user);
  const [sub, used] = await Promise.all([
    user ? Subscription.findOne({ userId: user._id, expiresAt: { $gt: new Date() } }).lean() : null,
    key ? ActorUsage.findOne({ key, day: today() }).lean() : null,
  ]);
  const s = settings();
  const tier = user?.role === 'admin' ? 'admin' : sub ? 'subscriber' : user ? 'member' : 'visitor';
  const lim = tier === 'visitor' ? s.visitor : s.member;
  const unlimited = tier === 'admin' || tier === 'subscriber';
  return {
    tier,
    signedIn: !!user,
    subscribed: tier === 'subscriber',
    expiresAt: sub?.expiresAt ?? null,
    messagesLimit: unlimited ? null : lim.messages,
    messagesLeft: unlimited ? null : Math.max(0, lim.messages - (used?.messages ?? 0)),
    aiLimit: unlimited ? null : lim.ai,
    aiLeft: unlimited ? null : Math.max(0, lim.ai - (used?.ai ?? 0)),
    dictResults: unlimited ? 15 : lim.dict,
    subscriptionsEnabled: subscriptionsEnabled(),
    priceNgn: s.priceNgn,
    passDays: s.passDays,
    payments: subscriptionsEnabled() && !!process.env.PAYSTACK_SECRET_KEY,
  };
}

export async function recordUsage(key, { ai = false } = {}) {
  if (!key) return;
  await ActorUsage.updateOne({ key, day: today() }, { $inc: { messages: 1, ai: ai ? 1 : 0 }, $setOnInsert: { at: new Date() } }, { upsert: true });
}

export async function freeBudgetLeft() {
  const d = await DailyUsage.findOne({ day: today() }).lean();
  return (d?.aiCalls ?? 0) < settings().freeDaily;
}

export async function recordFreeAi() {
  await DailyUsage.updateOne({ day: today() }, { $inc: { aiCalls: 1 } }, { upsert: true });
}

export async function todayAiCalls() {
  return (await DailyUsage.findOne({ day: today() }).lean())?.aiCalls ?? 0;
}
