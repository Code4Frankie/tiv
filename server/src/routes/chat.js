import { Router } from 'express';
import express from 'express';
import Example from '../models/Example.js';
import Feedback from '../models/Feedback.js';
import { retrieve } from '../lib/retrieve.js';
import { buildSystemPrompt, askClaude } from '../lib/claude.js';

const router = Router();
router.use(express.json({ limit: '50kb' }));

// Keep the last 8 turns, make them alternate user/assistant and end with an assistant turn.
function cleanHistory(raw) {
  const out = [];
  for (const h of Array.isArray(raw) ? raw.slice(-8) : []) {
    if (!['user', 'assistant'].includes(h?.role) || typeof h.content !== 'string') continue;
    const prev = out[out.length - 1];
    if (!prev && h.role !== 'user') continue;
    if (prev && prev.role === h.role) continue;
    out.push({ role: h.role, content: h.content.slice(0, 2000) });
  }
  if (out.length && out[out.length - 1].role === 'user') out.pop();
  return out;
}

router.post('/chat', async (req, res) => {
  const message = String(req.body?.message ?? '').trim();
  if (!message || message.length > 1000) return res.status(400).json({ error: 'Write a message of up to 1000 characters.' });
  const history = cleanHistory(req.body?.history);
  const lastUser = [...history].reverse().find((h) => h.role === 'user');
  try {
    const [entries, examples] = await Promise.all([
      retrieve(`${message} ${lastUser?.content ?? ''}`),
      Example.find().sort({ createdAt: -1 }).limit(20).lean(),
    ]);
    const reply = await askClaude(buildSystemPrompt(entries, examples), [...history, { role: 'user', content: message }]);
    res.json({ reply });
  } catch (err) {
    console.error('chat error:', err.message);
    res.status(502).json({ error: 'The assistant could not answer right now. Please try again.' });
  }
});

router.post('/feedback', async (req, res) => {
  const { rating, question, answer, correction } = req.body ?? {};
  if (!['good', 'bad'].includes(rating)) return res.status(400).json({ error: 'rating must be good or bad' });
  await Feedback.create({
    rating,
    question: String(question ?? '').slice(0, 1000),
    answer: String(answer ?? '').slice(0, 2000),
    correction: String(correction ?? '').slice(0, 2000),
  });
  res.json({ ok: true });
});

export default router;
