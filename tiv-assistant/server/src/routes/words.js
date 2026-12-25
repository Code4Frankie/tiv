import { Router } from 'express';
import express from 'express';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import Contribution from '../models/Contribution.js';
import { checkWord } from '../lib/validate.js';
import { whoIs } from '../lib/who.js';
import { submitWord, agreeWith, communityCfg } from '../lib/community.js';
import { allRows } from '../lib/retrieve.js';

const router = Router();
router.use(express.json({ limit: '10kb' }));
const limit = rateLimit({ windowMs: 60 * 60 * 1000, limit: 60, standardHeaders: true, legacyHeaders: false });

const shape = (c, me) => ({
  id: String(c._id), tiv: c.tiv, english: c.english, count: c.count,
  needs: Math.max(0, communityCfg().acceptAt - c.count),
  mine: !!me && c.contributors.some((x) => x.key === me.key),
});

// The word of the day: the same word all day for everyone, a new one tomorrow.
router.get('/today', async (_req, res) => {
  const rows = (await allRows())
    .filter((r) => !/\s/.test(r.tiv) && r.english.length <= 30 && !/[(/]/.test(r.english))
    .sort((a, b) => a.kTiv.localeCompare(b.kTiv) || a.kEn.localeCompare(b.kEn));
  if (!rows.length) return res.json({ word: null });
  const day = Math.floor(Date.now() / 86400000);
  const r = rows[day % rows.length];
  res.json({ word: { tiv: r.tiv, english: r.english, verified: !!r.verified } });
});

// A few suggestions waiting for a second or third opinion.
router.get('/pending', async (req, res) => {
  const me = whoIs(req);
  const items = await Contribution.aggregate([
    { $match: { status: 'pending', count: { $lt: communityCfg().acceptAt }, ...(me ? { 'contributors.key': { $ne: me.key } } : {}) } },
    { $sample: { size: 6 } },
  ]);
  res.json({ acceptAt: communityCfg().acceptAt, items: items.map((c) => shape(c, me)) });
});

router.get('/leaders', async (_req, res) => {
  const rows = await Contribution.aggregate([
    { $match: { status: 'accepted' } },
    { $unwind: '$contributors' },
    { $match: { 'contributors.key': /^user:/ } },
    { $group: { _id: '$contributors.key', name: { $last: '$contributors.name' }, words: { $sum: 1 } } },
    { $sort: { words: -1 } },
    { $limit: 5 },
  ]);
  res.json(rows.map((r) => ({ name: r.name, words: r.words })));
});

router.post('/', limit, async (req, res) => {
  const who = whoIs(req);
  if (!who) return res.status(400).json({ error: 'Reload the page and try again.' });
  const w = checkWord(req.body?.tiv, req.body?.english);
  if (w.error) return res.status(400).json({ error: w.error });
  const out = await submitWord(w, who);
  const cfg = communityCfg();
  const say = {
    added: `Thank you! Your word is in. It joins the dictionary when ${cfg.acceptAt} different people agree.`,
    matched: 'Thank you! You matched another suggestion, which brings it closer to the dictionary.',
    already: 'You have already suggested this one.',
    exists: 'That word and meaning are already in the dictionary.',
    full: 'This word already has several suggested meanings. Please agree with one of them in the list instead.',
    limit: 'You have reached today\'s limit for new words. Come back tomorrow.',
    busy: 'Please try again in a moment.',
    invalid: 'Please check the word and the meaning.',
  };
  res.status(['limit', 'invalid'].includes(out.status) ? 429 : 200).json({ status: out.status, message: say[out.status], item: out.contribution ? shape(out.contribution, who) : null });
});

router.post('/:id/agree', limit, async (req, res) => {
  const who = whoIs(req);
  if (!who) return res.status(400).json({ error: 'Reload the page and try again.' });
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Not found' });
  const out = await agreeWith(req.params.id, who);
  if (out.status === 'gone') return res.status(404).json({ error: 'This suggestion is no longer open.' });
  res.json({ status: out.status, item: shape(out.contribution, who) });
});

export default router;
