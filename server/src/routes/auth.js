import { Router } from 'express';
import express from 'express';
import rateLimit from 'express-rate-limit';
import User from '../models/User.js';
import { hashPassword, checkPassword, signToken, publicUser, sameSecret } from '../lib/auth.js';
import { getAccess, visitorIdOf } from '../lib/access.js';

const router = Router();
router.use(express.json({ limit: '20kb' }));

const limit = (windowMin, n) => rateLimit({ windowMs: windowMin * 60 * 1000, limit: n, standardHeaders: true, legacyHeaders: false });
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function readSignup(body) {
  const name = String(body?.name ?? '').trim();
  const email = String(body?.email ?? '').trim().toLowerCase();
  const password = String(body?.password ?? '');
  if (name.length < 2 || name.length > 80) return { error: 'Enter your name (2 to 80 characters).' };
  if (!EMAIL.test(email) || email.length > 254) return { error: 'Enter a valid email address.' };
  if (password.length < 8 || password.length > 200) return { error: 'Use a password of 8 to 200 characters.' };
  return { name, email, password };
}

async function createAccount(res, { name, email, password }, role) {
  if (await User.exists({ email })) return res.status(409).json({ error: 'An account with this email already exists. Try signing in.' });
  const user = await User.create({ name, email, passwordHash: await hashPassword(password), role });
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
}

router.post('/signup', limit(60, 10), async (req, res) => {
  const d = readSignup(req.body);
  if (d.error) return res.status(400).json({ error: d.error });
  await createAccount(res, d, 'user');
});

// Admin accounts need the secret admin sign-up code (ADMIN_SIGNUP_CODE, or the older ADMIN_KEY).
router.post('/signup-admin', limit(60, 5), async (req, res) => {
  const secret = process.env.ADMIN_SIGNUP_CODE || process.env.ADMIN_KEY;
  if (!secret) return res.status(503).json({ error: 'Admin sign-up is switched off.' });
  const d = readSignup(req.body);
  if (d.error) return res.status(400).json({ error: d.error });
  if (!sameSecret(req.body?.code ?? '', secret)) return res.status(403).json({ error: 'Wrong admin sign-up code.' });
  await createAccount(res, d, 'admin');
});

let dummyHash;
router.post('/signin', limit(15, 20), async (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '').slice(0, 200);
  const user = await User.findOne({ email });
  dummyHash ||= await hashPassword('not-a-real-password'); // keeps timing similar when the email is unknown
  const ok = await checkPassword(password, user?.passwordHash ?? dummyHash);
  if (!user || !ok || user.disabled) return res.status(401).json({ error: 'Wrong email or password.' });
  res.json({ token: signToken(user), user: publicUser(user) });
});

router.get('/me', async (req, res) => {
  const visitorId = visitorIdOf(req);
  res.json({
    user: req.user ? publicUser(req.user) : null,
    access: visitorId ? await getAccess(visitorId, req.user?._id) : null,
  });
});

export default router;
