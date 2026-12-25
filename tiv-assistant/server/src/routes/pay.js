import { Router } from 'express';
import express from 'express';
import crypto from 'node:crypto';
import rateLimit from 'express-rate-limit';
import Payment from '../models/Payment.js';
import { getAccess, settings, visitorIdOf, subscriptionsEnabled } from '../lib/access.js';
import { requireAuth } from '../lib/auth.js';
import { initTransaction, validSignature } from '../lib/paystack.js';
import { activatePayment } from '../lib/activate.js';

const router = Router();
// The raw body is kept because Paystack signs it.
router.use(express.json({ limit: '50kb', verify: (req, _res, buf) => { req.rawBody = buf; } }));

const limit = (n) => rateLimit({ windowMs: 60 * 60 * 1000, limit: n, standardHeaders: true, legacyHeaders: false });
const needPayments = (res) => {
  if (!subscriptionsEnabled()) { res.status(503).json({ error: 'Subscriptions are not available yet.' }); return false; }
  if (process.env.PAYSTACK_SECRET_KEY) return true;
  res.status(503).json({ error: 'Payments are not set up yet.' });
  return false;
};

// Only signed-in users can subscribe; the pass belongs to their account.
router.post('/start', requireAuth, limit(20), async (req, res) => {
  if (!needPayments(res)) return;
  const s = settings();
  const reference = `tiv_${crypto.randomBytes(10).toString('hex')}`;
  try {
    await Payment.create({ reference, userId: req.user._id, email: req.user.email, amountKobo: s.priceNgn * 100, days: s.passDays });
    const origin = (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',')[0].trim();
    const data = await initTransaction({ email: req.user.email, amountKobo: s.priceNgn * 100, reference, callbackUrl: `${origin}/chat` });
    res.json({ url: data.authorization_url });
  } catch (err) {
    console.error('pay start:', err.message);
    res.status(502).json({ error: 'Could not start the payment. Please try again.' });
  }
});

// The browser returns from Paystack to /chat?reference=... and calls this.
router.post('/verify', limit(60), async (req, res) => {
  if (!needPayments(res)) return;
  try {
    const out = await activatePayment(String(req.body?.reference ?? ''));
    res.json({ status: out.status, access: await getAccess(visitorIdOf(req), req.user) });
  } catch (err) {
    console.error('pay verify:', err.message);
    res.status(400).json({ error: 'We could not confirm this payment yet. If you were charged, wait a minute and reload.' });
  }
});

// Paystack calls this itself, so the pass is activated even if the buyer closes the browser.
router.post('/webhook', async (req, res) => {
  if (!validSignature(req.rawBody, req.get('x-paystack-signature'))) return res.sendStatus(401);
  try {
    if (req.body?.event === 'charge.success') await activatePayment(String(req.body.data?.reference ?? ''));
  } catch (err) {
    console.error('webhook:', err.message);
    if (!/^Unknown payment/.test(err.message)) return res.sendStatus(500); // Paystack will retry
  }
  res.sendStatus(200);
});

export default router;
