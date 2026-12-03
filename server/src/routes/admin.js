import { Router } from 'express';
import express from 'express';
import { requireAdmin } from '../lib/auth.js';
import User from '../models/User.js';
import Entry from '../models/Entry.js';
import Feedback from '../models/Feedback.js';
import Example from '../models/Example.js';
import { importEntries, parseLines } from '../lib/importer.js';
import { escapeRegex, norm } from '../lib/normalize.js';
import { clearDictionaryCache } from '../lib/retrieve.js';
import { aiHealth } from '../lib/status.js';
import { todayAiCalls, settings } from '../lib/access.js';
import Subscription from '../models/Subscription.js';
import Payment from '../models/Payment.js';
import Visitor from '../models/Visitor.js';

const router = Router();
router.use(express.json({ limit: '2mb' }));

router.use(requireAdmin);

router.get('/status', async (_req, res) => {
  const [aiToday, activeSubscribers, paidPayments, visitors, users] = await Promise.all([
    todayAiCalls(),
    Subscription.countDocuments({ expiresAt: { $gt: new Date() } }),
    Payment.countDocuments({ status: 'paid' }),
    Visitor.countDocuments(),
    User.countDocuments(),
  ]);
  res.json({ ai: aiHealth, aiToday, activeSubscribers, paidPayments, visitors, users, settings: settings(), paymentsReady: !!process.env.PAYSTACK_SECRET_KEY });
});

router.get('/users', async (_req, res) => {
  const users = await User.find().sort({ createdAt: -1 }).limit(200).select('name email role disabled createdAt').lean();
  const subs = await Subscription.find({ userId: { $in: users.map((u) => u._id) }, expiresAt: { $gt: new Date() } }).select('userId expiresAt').lean();
  const until = new Map(subs.map((x) => [String(x.userId), x.expiresAt]));
  res.json(users.map((u) => ({ ...u, subscribedUntil: until.get(String(u._id)) ?? null })));
});

router.patch('/users/:id', async (req, res) => {
  if (String(req.user._id) === req.params.id) return res.status(400).json({ error: 'You cannot disable your own account.' });
  const u = await User.findByIdAndUpdate(req.params.id, { disabled: !!req.body?.disabled }, { new: true }).select('name email disabled');
  if (!u) return res.status(404).json({ error: 'Not found' });
  res.json(u);
});

router.get('/entries', async (req, res) => {
  const search = norm(req.query.search || '');
  const filter = search
    ? { $or: [{ kTiv: new RegExp(escapeRegex(search)) }, { kEn: new RegExp(escapeRegex(search)) }] }
    : {};
  const [items, total] = await Promise.all([
    Entry.find(filter).sort({ kTiv: 1 }).limit(100).select('tiv english pos source verified').lean(),
    Entry.countDocuments(filter),
  ]);
  res.json({ items, total });
});

router.patch('/entries/:id', async (req, res) => {
  const e = await Entry.findByIdAndUpdate(req.params.id, { verified: !!req.body?.verified }, { new: true }).select('tiv english verified');
  if (!e) return res.status(404).json({ error: 'Not found' });
  clearDictionaryCache();
  res.json(e);
});

router.post('/import', async (req, res) => {
  const rows = parseLines(req.body?.data).map((r) => ({
    ...r,
    source: String(req.body?.source || 'import').slice(0, 100),
    verified: !!req.body?.verified,
  }));
  const result = await importEntries(rows);
  clearDictionaryCache();
  res.json(result);
});

router.get('/feedback', async (_req, res) => {
  res.json(await Feedback.find().sort({ createdAt: -1 }).limit(200).lean());
});

router.get('/examples', async (_req, res) => {
  res.json(await Example.find().sort({ createdAt: -1 }).lean());
});

router.post('/examples', async (req, res) => {
  const q = String(req.body?.q ?? '').trim();
  const a = String(req.body?.a ?? '').trim();
  if (!q || !a) return res.status(400).json({ error: 'q and a are required' });
  res.json(await Example.create({ q, a }));
});

router.delete('/examples/:id', async (req, res) => {
  await Example.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

export default router;
