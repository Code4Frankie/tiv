import { Router } from 'express';
import express from 'express';
import { requireAdmin } from '../lib/auth.js';
import User from '../models/User.js';
import Contribution from '../models/Contribution.js';
import Post from '../models/Post.js';
import Media from '../models/Media.js';
import { acceptContribution } from '../lib/community.js';
import Entry from '../models/Entry.js';
import Feedback from '../models/Feedback.js';
import Example from '../models/Example.js';
import { importEntries, parseLines } from '../lib/importer.js';
import { escapeRegex, norm } from '../lib/normalize.js';
import { clearDictionaryCache } from '../lib/retrieve.js';
import { aiHealth } from '../lib/status.js';
import { mailMode } from '../lib/mailer.js';
import { todayAiCalls, settings, subscriptionsEnabled } from '../lib/access.js';
import Subscription from '../models/Subscription.js';
import Payment from '../models/Payment.js';
import ActorUsage from '../models/ActorUsage.js';
import FamilyTree from '../models/FamilyTree.js';
import Person from '../models/Person.js';
import { promoCfg } from '../lib/promo.js';

const router = Router();
router.use(express.json({ limit: '2mb' }));

router.use(requireAdmin);

// People who finished the New Year reward (added the words), so the data can be sent.
router.get('/promo', async (_req, res) => {
  const cfg = promoCfg();
  const [started, done] = await Promise.all([
    User.countDocuments({ createdAt: { $gte: new Date(cfg.start), $lt: new Date(cfg.end) } }),
    User.find({ promoDoneAt: { $ne: null } }).sort({ promoDoneAt: 1 }).limit(500).select('name email promoDoneAt createdAt').lean(),
  ]);
  res.json({ start: cfg.start, end: cfg.end, needed: cfg.needed, gb: cfg.gb, signedUp: started, finished: done });
});

router.get('/status', async (_req, res) => {
  const [aiToday, activeSubscribers, paidPayments, visitors, users, pendingWords, topics, familyTrees, familyPeople] = await Promise.all([
    todayAiCalls(),
    Subscription.countDocuments({ expiresAt: { $gt: new Date() } }),
    Payment.countDocuments({ status: 'paid' }),
    ActorUsage.distinct('key', { key: /^visitor:/ }).then((k) => k.length),
    User.countDocuments(),
    Contribution.countDocuments({ status: 'pending' }),
    Post.countDocuments({ kind: 'topic', status: 'visible' }),
    FamilyTree.countDocuments(),
    Person.countDocuments(),
  ]);
  res.json({ ai: aiHealth, aiToday, activeSubscribers, paidPayments, visitors, users, pendingWords, topics, familyTrees, familyPeople, email: mailMode(), settings: settings(), subscriptionsEnabled: subscriptionsEnabled(), paymentsReady: !!process.env.PAYSTACK_SECRET_KEY });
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

router.get('/contributions', async (req, res) => {
  const status = ['pending', 'accepted', 'rejected', 'expired'].includes(req.query.status) ? req.query.status : 'pending';
  const items = await Contribution.find({ status }).sort({ count: -1, createdAt: -1 }).limit(150).select('tiv english count status reason createdAt contributors.name').lean();
  res.json(items);
});

router.post('/contributions/:id/accept', async (req, res) => {
  const c = await Contribution.findById(req.params.id);
  if (!c) return res.status(404).json({ error: 'Not found' });
  await acceptContribution(c);
  res.json({ ok: true });
});

router.post('/contributions/:id/reject', async (req, res) => {
  await Contribution.updateOne({ _id: req.params.id }, { status: 'rejected', reason: 'Rejected by an admin' });
  res.json({ ok: true });
});

router.get('/posts', async (req, res) => {
  const filter = req.query.filter === 'all' ? {} : { $or: [{ status: 'hidden' }, { 'reports.0': { $exists: true }, status: 'visible' }] };
  const items = await Post.find({ ...filter, status: { $ne: 'deleted' } }).sort({ updatedAt: -1 }).limit(100).lean();
  res.json(items.map((p) => ({ id: String(p._id), kind: p.kind, title: p.title, body: p.body, authorName: p.authorName, status: p.status, reports: p.reports.length, media: p.media.length, createdAt: p.createdAt })));
});

router.patch('/posts/:id', async (req, res) => {
  const status = req.body?.status;
  if (!['visible', 'hidden', 'deleted'].includes(status)) return res.status(400).json({ error: 'Bad status' });
  const p = await Post.findByIdAndUpdate(req.params.id, { status, ...(status === 'visible' ? { reports: [] } : {}) }, { new: true }).lean();
  if (!p) return res.status(404).json({ error: 'Not found' });
  if (status === 'deleted' && p.media?.length) await Media.deleteMany({ _id: { $in: p.media.map((m) => m.id) } });
  res.json({ ok: true });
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
