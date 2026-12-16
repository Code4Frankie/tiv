import { Router } from 'express';
import express from 'express';
import rateLimit from 'express-rate-limit';
import User from '../models/User.js';
import EmailToken from '../models/EmailToken.js';
import { hashPassword, checkPassword, signToken, publicUser, sameSecret } from '../lib/auth.js';
import { getAccess, visitorIdOf } from '../lib/access.js';
import { mailReady, sendMail } from '../lib/mailer.js';
import { verifyEmailMessage, resetEmailMessage } from '../lib/emailTemplates.js';
import { issueToken, consumeToken, recentlyIssued } from '../lib/emailTokens.js';

const router = Router();
router.use(express.json({ limit: '20kb' }));

const limit = (windowMin, n) => rateLimit({ windowMs: windowMin * 60 * 1000, limit: n, standardHeaders: true, legacyHeaders: false });
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const strictLogin = () => process.env.REQUIRE_VERIFIED_EMAIL !== '0'; // set REQUIRE_VERIFIED_EMAIL=0 to let unverified accounts sign in
const origin = () => (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',')[0].trim().replace(/\/$/, '');
const GENERIC = 'If that address has an account that needs this, we sent an email. Check your inbox and spam folder.';

function readSignup(body) {
  const name = String(body?.name ?? '').trim();
  const email = String(body?.email ?? '').trim().toLowerCase();
  const password = String(body?.password ?? '');
  if (name.length < 2 || name.length > 80) return { error: 'Enter your name (2 to 80 characters).' };
  if (!EMAIL.test(email) || email.length > 254) return { error: 'Enter a valid email address.' };
  if (password.length < 8 || password.length > 200) return { error: 'Use a password of 8 to 200 characters.' };
  return { name, email, password };
}

async function sendVerification(user) {
  if (await recentlyIssued(user._id, 'verify')) return { sent: false, cooldown: true };
  const raw = await issueToken(user._id, 'verify', 24 * 3600 * 1000);
  return sendMail({ to: user.email, ...verifyEmailMessage(user.name.split(' ')[0], `${origin()}/verify-email?token=${raw}`) });
}

async function sendReset(user) {
  if (await recentlyIssued(user._id, 'reset')) return;
  const raw = await issueToken(user._id, 'reset', 3600 * 1000);
  await sendMail({ to: user.email, ...resetEmailMessage(user.name.split(' ')[0], `${origin()}/reset-password?token=${raw}`) });
}

router.post('/signup', limit(60, 10), async (req, res) => {
  const d = readSignup(req.body);
  if (d.error) return res.status(400).json({ error: d.error });
  if (await User.exists({ email: d.email })) return res.status(409).json({ error: 'An account with this email already exists. Try signing in.' });
  // If email is not set up on the server, nobody could confirm an address, so the account is trusted as it is.
  const canVerify = mailReady();
  const user = await User.create({ name: d.name, email: d.email, passwordHash: await hashPassword(d.password), role: 'user', emailVerified: !canVerify });
  if (!canVerify) return res.status(201).json({ token: signToken(user), user: publicUser(user) });
  let emailSent = false;
  try { emailSent = !!(await sendVerification(user)).sent; } catch (e) { console.error('verification email:', e.message); }
  res.status(201).json({ needsVerification: true, email: user.email, emailSent });
});

// Admin accounts need the secret admin sign-up code. The code proves who they are, so no email check is needed.
router.post('/signup-admin', limit(60, 5), async (req, res) => {
  const secret = process.env.ADMIN_SIGNUP_CODE || process.env.ADMIN_KEY;
  if (!secret) return res.status(503).json({ error: 'Admin sign-up is switched off.' });
  const d = readSignup(req.body);
  if (d.error) return res.status(400).json({ error: d.error });
  if (!sameSecret(req.body?.code ?? '', secret)) return res.status(403).json({ error: 'Wrong admin sign-up code.' });
  if (await User.exists({ email: d.email })) return res.status(409).json({ error: 'An account with this email already exists. Try signing in.' });
  const user = await User.create({ name: d.name, email: d.email, passwordHash: await hashPassword(d.password), role: 'admin', emailVerified: true });
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

let dummyHash;
router.post('/signin', limit(15, 20), async (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '').slice(0, 200);
  const user = await User.findOne({ email });
  dummyHash ||= await hashPassword('not-a-real-password'); // keeps timing similar when the email is unknown
  const ok = await checkPassword(password, user?.passwordHash ?? dummyHash);
  if (!user || !ok || user.disabled) return res.status(401).json({ error: 'Wrong email or password.' });
  if (!user.emailVerified && strictLogin()) {
    return res.status(403).json({ error: 'Please confirm your email address first. We sent you a link when you signed up.', code: 'unverified' });
  }
  res.json({ token: signToken(user), user: publicUser(user) });
});

// The link in the verification email lands on the website, which calls this.
router.post('/verify-email', limit(15, 30), async (req, res) => {
  const t = await consumeToken(req.body?.token ?? '', 'verify');
  const user = t && (await User.findByIdAndUpdate(t.userId, { emailVerified: true }, { new: true }));
  if (!user || user.disabled) return res.status(400).json({ error: 'This link has expired or was already used. Please ask for a new one.' });
  res.json({ token: signToken(user), user: publicUser(user) });
});

router.post('/resend-verification', limit(60, 5), async (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const user = EMAIL.test(email) ? await User.findOne({ email }) : null;
  if (user && !user.emailVerified && !user.disabled) {
    try { await sendVerification(user); } catch (e) { console.error('verification email:', e.message); }
  }
  res.json({ message: GENERIC });
});

router.post('/forgot-password', limit(60, 5), async (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const user = EMAIL.test(email) ? await User.findOne({ email }) : null;
  if (user && !user.disabled) {
    try { await sendReset(user); } catch (e) { console.error('reset email:', e.message); }
  }
  res.json({ message: GENERIC }); // the same answer whether or not the account exists
});

router.post('/reset-password', limit(15, 20), async (req, res) => {
  const password = String(req.body?.password ?? '');
  if (password.length < 8 || password.length > 200) return res.status(400).json({ error: 'Use a password of 8 to 200 characters.' });
  const t = await consumeToken(req.body?.token ?? '', 'reset');
  if (!t) return res.status(400).json({ error: 'This link has expired or was already used. Please ask for a new one.' });
  const user = await User.findByIdAndUpdate(
    t.userId,
    { passwordHash: await hashPassword(password), passwordChangedAt: new Date(), emailVerified: true },
    { new: true }
  );
  if (!user || user.disabled) return res.status(400).json({ error: 'This account is not available.' });
  await EmailToken.deleteMany({ userId: user._id, type: 'reset' });
  res.json({ token: signToken(user), user: publicUser(user) });
});

router.get('/me', async (req, res) => {
  const visitorId = visitorIdOf(req);
  res.json({
    user: req.user ? publicUser(req.user) : null,
    access: visitorId || req.user ? await getAccess(visitorId, req.user) : null,
  });
});

export default router;
