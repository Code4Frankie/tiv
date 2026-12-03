import Visitor from '../models/Visitor.js';
import Subscription from '../models/Subscription.js';
import DailyUsage from '../models/DailyUsage.js';

const VISITOR_RE = /^[A-Za-z0-9-]{16,64}$/;
export const visitorIdOf = (req) => {
  const v = req.get('x-visitor-id') || '';
  return VISITOR_RE.test(v) ? v : null;
};

const num = (key, fallback) => {
  const n = Number(process.env[key]);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};
export const settings = () => ({
  freeUses: num('FREE_AI_USES', 5),          // free AI answers per device, in total
  freeDaily: num('FREE_DAILY_AI_LIMIT', 100), // free AI answers across all users per day
  priceNgn: num('PASS_PRICE_NGN', 1000),     // price of one pass in naira
  passDays: num('PASS_DAYS', 30),            // days one pass lasts
});

const today = () => new Date().toISOString().slice(0, 10);

export async function getAccess(visitorId, userId = null) {
  const [sub, visitor] = await Promise.all([
    userId ? Subscription.findOne({ userId, expiresAt: { $gt: new Date() } }).lean() : null,
    visitorId ? Visitor.findOne({ visitorId }).lean() : null,
  ]);
  const s = settings();
  return {
    signedIn: !!userId,
    subscribed: !!sub,
    expiresAt: sub?.expiresAt ?? null,
    freeLeft: Math.max(0, s.freeUses - (visitor?.freeUsed ?? 0)),
    freeLimit: s.freeUses,
    priceNgn: s.priceNgn,
    passDays: s.passDays,
    payments: !!process.env.PAYSTACK_SECRET_KEY,
  };
}

export async function freeBudgetLeft() {
  const d = await DailyUsage.findOne({ day: today() }).lean();
  return (d?.aiCalls ?? 0) < settings().freeDaily;
}

export async function recordFreeUse(visitorId) {
  await Promise.all([
    Visitor.updateOne({ visitorId }, { $inc: { freeUsed: 1 } }, { upsert: true }),
    DailyUsage.updateOne({ day: today() }, { $inc: { aiCalls: 1 } }, { upsert: true }),
  ]);
}

export async function todayAiCalls() {
  return (await DailyUsage.findOne({ day: today() }).lean())?.aiCalls ?? 0;
}
