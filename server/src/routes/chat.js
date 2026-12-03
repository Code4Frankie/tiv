import { Router } from 'express';
import express from 'express';
import Example from '../models/Example.js';
import Feedback from '../models/Feedback.js';
import { retrieve } from '../lib/retrieve.js';
import { buildSystemPrompt, askClaude } from '../lib/claude.js';
import { dictionaryReply } from '../lib/dictionaryReply.js';
import { getAccess, freeBudgetLeft, recordFreeUse, visitorIdOf } from '../lib/access.js';
import { markAi } from '../lib/status.js';

const router = Router();

// Keep the last 8 turns, make them alternate user/assistant and end with an assistant turn.
function cleanHistory(raw) {
  const out = [];
  for (const h of Array.isArray(raw) ? raw.slice(-8) : []) {
    if (!['user', 'assistant'].includes(h?.role) || typeof h.content !== 'string') continue;
    const prev = out[out.length - 1];
    if (!prev && h.role !== 'user') continue;
    if (prev && prev.role === h.role) { prev.content = h.content.slice(0, 2000); continue; }
    out.push({ role: h.role, content: h.content.slice(0, 2000) });
  }
  if (out.length && out[out.length - 1].role === 'user') out.pop();
  return out;
}

const key = (s) => String(s).toLowerCase().normalize('NFD').replace(/\p{M}+/gu, '').replace(/[^\p{L}\p{N}']+/gu, ' ').trim();

router.post('/chat', express.json({ limit: '50kb' }), async (req, res) => {
  const message = String(req.body?.message ?? '').trim();
  if (!message || message.length > 1000) return res.status(400).json({ error: 'Write a message of up to 1000 characters.' });
  const visitorId = visitorIdOf(req);
  if (!visitorId) return res.status(400).json({ error: 'Missing visitor id. Reload the page.' });

  try {
    const history = cleanHistory(req.body?.history);
    const lastUser = [...history].reverse().find((h) => h.role === 'user');
    const access = await getAccess(visitorId, req.user?._id);

    // 1. A question a native speaker already answered: free for everyone, no AI.
    const examples = await Example.find().sort({ createdAt: -1 }).limit(300).lean();
    const hit = examples.find((x) => key(x.q) === key(message));
    if (hit) return res.json({ mode: 'example', reply: hit.a, access });

    // 2. Is the question inside the dictionary's scope?
    const { entries, topScore } = await retrieve(`${message} ${lastUser?.content ?? ''}`);
    const inScope = topScore >= 3;

    // 3. Who may use the AI?
    let allowAi = false;
    let paywall = null;
    if (access.subscribed) allowAi = true;
    else if (!inScope) paywall = 'out_of_scope';
    else if (access.freeLeft <= 0) paywall = 'free_limit';
    else allowAi = true;

    let notice = null;
    if (allowAi && !access.subscribed && !(await freeBudgetLeft())) { allowAi = false; notice = 'busy'; }

    // 4. Ask the AI. If it fails (for example, unpaid account), fall back to the dictionary.
    if (allowAi) {
      try {
        const reply = await askClaude(buildSystemPrompt(entries, examples.slice(0, 20)), [...history, { role: 'user', content: message }]);
        markAi(true);
        if (!access.subscribed) await recordFreeUse(visitorId);
        return res.json({ mode: 'ai', reply, access: await getAccess(visitorId, req.user?._id) });
      } catch (err) {
        console.error('chat error:', err.message);
        markAi(false, err);
        notice = 'ai_down';
      }
    }

    // 5. Dictionary answer (and a subscribe prompt if the AI is needed).
    const reply = paywall === 'out_of_scope'
      ? 'I could not find this in my dictionary. Subscribe to ask me anything in Tiv.'
      : dictionaryReply(entries);
    res.json({ mode: 'dictionary', reply, paywall, notice, access });
  } catch (err) {
    console.error('chat failure:', err.message);
    res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
});

router.post('/feedback', express.json({ limit: '50kb' }), async (req, res) => {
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
