import { Router } from 'express';
import express from 'express';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import Media from '../models/Media.js';
import { requireAuth } from '../lib/auth.js';
import { sniffMedia } from '../lib/validate.js';

const router = Router();
const raw = express.raw({ type: (req) => /^(image|audio)\//.test(req.headers['content-type'] || ''), limit: '2mb' });

// Members only: it keeps anonymous uploads (and the abuse that comes with them) out.
router.post('/', requireAuth, rateLimit({ windowMs: 60 * 60 * 1000, limit: 30 }), raw, async (req, res) => {
  const buf = req.body;
  if (!Buffer.isBuffer(buf) || !buf.length) return res.status(400).json({ error: 'Send a photo or an audio file (up to 2 MB).' });
  const type = sniffMedia(buf);
  if (!type) return res.status(400).json({ error: 'Only photos (JPG, PNG, WebP, GIF) and audio files are allowed.' });
  const today = await Media.countDocuments({ ownerId: req.user._id, createdAt: { $gt: new Date(Date.now() - 86400000) } });
  if (today >= 20) return res.status(429).json({ error: 'You can upload 20 files a day. Try again tomorrow.' });
  const m = await Media.create({ ownerId: req.user._id, kind: type.kind, mime: type.mime, size: buf.length, data: buf });
  res.status(201).json({ id: String(m._id), kind: m.kind, mime: m.mime });
});

router.get('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.sendStatus(404);
  const m = await Media.findById(req.params.id).lean();
  if (!m) return res.sendStatus(404);
  const data = m.data.buffer ? Buffer.from(m.data.buffer) : Buffer.from(m.data);
  res.set({
    'Content-Type': m.mime,
    'Cache-Control': 'public, max-age=31536000, immutable',
    'X-Content-Type-Options': 'nosniff',
    'Cross-Origin-Resource-Policy': 'cross-origin', // the website is on another address than the API
    'Accept-Ranges': 'bytes',
  });
  // Safari needs range requests to play audio.
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.get('range') || '');
  if (range) {
    const start = range[1] ? Number(range[1]) : 0;
    const end = range[2] ? Math.min(Number(range[2]), data.length - 1) : data.length - 1;
    if (start > end || start >= data.length) return res.status(416).set('Content-Range', `bytes */${data.length}`).end();
    res.status(206).set({ 'Content-Range': `bytes ${start}-${end}/${data.length}`, 'Content-Length': end - start + 1 });
    return res.end(data.subarray(start, end + 1));
  }
  res.set('Content-Length', data.length);
  res.end(data);
});

export default router;
