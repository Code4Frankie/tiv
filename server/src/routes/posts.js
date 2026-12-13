import { Router } from 'express';
import express from 'express';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import Post from '../models/Post.js';
import Media from '../models/Media.js';
import { checkPost } from '../lib/validate.js';
import { whoIs } from '../lib/who.js';

const router = Router();
router.use(express.json({ limit: '20kb' }));
const writeLimit = rateLimit({ windowMs: 60 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false });
const validId = (id) => mongoose.isValidObjectId(id);

const shape = (p, me) => ({
  id: String(p._id), kind: p.kind, topicId: p.topicId ? String(p.topicId) : null,
  title: p.title, body: p.body, authorName: p.authorName, authorRole: p.authorRole,
  createdAt: p.createdAt, lastActivityAt: p.lastActivityAt, replyCount: p.replyCount, likeCount: p.likeCount,
  likedByMe: !!me && p.likes.includes(me.key), mine: !!me && p.authorKey === me.key,
  media: (p.media || []).map((m) => ({ id: String(m.id), kind: m.kind })),
});

// Photos and voice notes are attached by id; they must be yours and not used yet.
async function takeMedia(ids, who) {
  const list = Array.isArray(ids) ? ids.filter(validId).slice(0, 2) : [];
  if (!list.length) return [];
  if (!who.userId) throw Object.assign(new Error('Sign in to add photos or voice notes.'), { user: true });
  const found = await Media.find({ _id: { $in: list }, ownerId: who.userId, attached: false }).select('kind').lean();
  if (found.length !== list.length) throw Object.assign(new Error('One of the files could not be used. Upload it again.'), { user: true });
  await Media.updateMany({ _id: { $in: list } }, { attached: true });
  return found.map((m) => ({ id: m._id, kind: m.kind }));
}

router.get('/', async (req, res) => {
  const me = whoIs(req);
  const before = req.query.before ? new Date(String(req.query.before)) : null;
  const filter = { kind: 'topic', status: 'visible', ...(before && !isNaN(before) ? { lastActivityAt: { $lt: before } } : {}) };
  const rows = await Post.find(filter).sort({ lastActivityAt: -1 }).limit(11).lean();
  res.json({ items: rows.slice(0, 10).map((p) => shape(p, me)), more: rows.length > 10 });
});

router.get('/:id', async (req, res) => {
  if (!validId(req.params.id)) return res.status(404).json({ error: 'Not found' });
  const me = whoIs(req);
  const topic = await Post.findOne({ _id: req.params.id, kind: 'topic', status: 'visible' }).lean();
  if (!topic) return res.status(404).json({ error: 'This topic is not available.' });
  const replies = await Post.find({ topicId: topic._id, kind: 'reply', status: 'visible' }).sort({ createdAt: 1 }).limit(200).lean();
  res.json({ topic: shape(topic, me), replies: replies.map((r) => shape(r, me)) });
});

async function create(req, res, kind, topic) {
  const who = whoIs(req);
  if (!who) return res.status(400).json({ error: 'Reload the page and try again.' });
  const c = checkPost(req.body ?? {}, kind === 'topic');
  if (c.error) return res.status(400).json({ error: c.error });
  let media;
  try { media = await takeMedia(req.body?.mediaIds, who); }
  catch (e) { if (e.user) return res.status(400).json({ error: e.message }); throw e; }
  const name = who.role === 'visitor' ? c.name || 'Visitor' : who.name;
  const post = await Post.create({
    kind, topicId: topic?._id, title: kind === 'topic' ? c.title : '', body: c.body,
    authorKey: who.key, authorName: name, authorRole: who.role, media,
  });
  if (topic) await Post.updateOne({ _id: topic._id }, { $inc: { replyCount: 1 }, $set: { lastActivityAt: new Date() } });
  res.status(201).json(shape(post.toObject(), who));
}

router.post('/', writeLimit, (req, res) => create(req, res, 'topic', null));

router.post('/:id/replies', writeLimit, async (req, res) => {
  if (!validId(req.params.id)) return res.status(404).json({ error: 'Not found' });
  const topic = await Post.findOne({ _id: req.params.id, kind: 'topic', status: 'visible' }).select('_id').lean();
  if (!topic) return res.status(404).json({ error: 'This topic is not available.' });
  await create(req, res, 'reply', topic);
});

router.post('/:id/like', writeLimit, async (req, res) => {
  const who = whoIs(req);
  if (!who || !validId(req.params.id)) return res.status(400).json({ error: 'Not possible.' });
  const p = await Post.findOne({ _id: req.params.id, status: 'visible' }).select('likes').lean();
  if (!p) return res.status(404).json({ error: 'Not found' });
  const liked = p.likes.includes(who.key);
  const upd = await Post.findByIdAndUpdate(req.params.id, liked ? { $pull: { likes: who.key }, $inc: { likeCount: -1 } } : { $addToSet: { likes: who.key }, $inc: { likeCount: 1 } }, { new: true }).select('likeCount').lean();
  res.json({ liked: !liked, likeCount: Math.max(0, upd.likeCount) });
});

// Three different people reporting a post hides it until an admin looks at it.
router.post('/:id/report', writeLimit, async (req, res) => {
  const who = whoIs(req);
  if (!who || !validId(req.params.id)) return res.status(400).json({ error: 'Not possible.' });
  const p = await Post.findOneAndUpdate({ _id: req.params.id, status: 'visible' }, { $addToSet: { reports: who.key } }, { new: true }).select('reports').lean();
  if (!p) return res.status(404).json({ error: 'Not found' });
  if (p.reports.length >= 3) await Post.updateOne({ _id: req.params.id }, { status: 'hidden' });
  res.json({ ok: true });
});

router.delete('/:id', async (req, res) => {
  const who = whoIs(req);
  if (!who || !validId(req.params.id)) return res.status(400).json({ error: 'Not possible.' });
  const p = await Post.findById(req.params.id).lean();
  if (!p || p.status === 'deleted') return res.status(404).json({ error: 'Not found' });
  if (p.authorKey !== who.key && who.role !== 'admin') return res.status(403).json({ error: 'You can only delete your own posts.' });
  await Post.updateOne({ _id: p._id }, { status: 'deleted' });
  if (p.media?.length) await Media.deleteMany({ _id: { $in: p.media.map((m) => m.id) } });
  if (p.kind === 'reply') await Post.updateOne({ _id: p.topicId }, { $inc: { replyCount: -1 } });
  res.json({ ok: true });
});

export default router;
