import 'dotenv/config';
import './lib/dns.js';
import 'express-async-errors'; // lets async route handlers send errors to the error handler instead of crashing
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import publicRoutes from './routes/chat.js';
import adminRoutes from './routes/admin.js';
import payRoutes from './routes/pay.js';
import authRoutes from './routes/auth.js';
import wordsRoutes from './routes/words.js';
import promoRoutes from './routes/promo.js';
import postsRoutes from './routes/posts.js';
import mediaRoutes from './routes/media.js';
import familyRoutes from './routes/family.js';
import { ensureMuemueTree } from './lib/familySeed.js';
import { maintenance } from './lib/community.js';
import User from './models/User.js';
import { mailMode } from './lib/mailer.js';
import { attachUser } from './lib/auth.js';

if (!process.env.ANTHROPIC_API_KEY) console.warn('ANTHROPIC_API_KEY is not set: the app will answer from the dictionary only.');
for (const k of ['MONGODB_URI', 'JWT_SECRET']) {
  if (!process.env[k]) { console.error(`Missing environment variable ${k}`); process.exit(1); }
}

const app = express();
app.set('trust proxy', 1); // Render sits behind a proxy
app.use(helmet());
app.use(cors({ origin: (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',').map((s) => s.trim()) }));

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.use('/api', attachUser); // sets req.user when a valid sign-in token is sent

// Routers with their own body limits are mounted first, so the small chat limit never applies to them.
app.use('/api/admin', rateLimit({ windowMs: 15 * 60 * 1000, limit: 200 }), adminRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/pay', payRoutes);
app.use('/api/words', wordsRoutes);
app.use('/api/promo', promoRoutes);
app.use('/api/posts', postsRoutes);
app.use('/api/media', mediaRoutes);
app.use('/api/families', familyRoutes);
const limiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: Number(process.env.RATE_LIMIT_PER_HOUR || 40), standardHeaders: true, legacyHeaders: false });
app.use('/api/chat', limiter);
app.use('/api', publicRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);
  const status = err.status && err.status < 500 ? err.status : 500;
  const msg = status === 413 ? 'That file is too large (2 MB limit).' : status === 400 ? 'Bad request' : status === 500 ? 'Server error' : 'Request failed';
  res.status(status).json({ error: msg });
});

if (process.env.JWT_SECRET.length < 16) { console.error('JWT_SECRET must be at least 16 characters.'); process.exit(1); }
await mongoose.connect(process.env.MONGODB_URI);
await mongoose.model('Entry').syncIndexes();
// Accounts made before email checking existed are trusted as they are.
await User.updateMany({ emailVerified: { $exists: false } }, { $set: { emailVerified: true } });
if (mailMode() === 'off') console.warn('Email is not set up (no BREVO_API_KEY or RESEND_API_KEY): new accounts are NOT being email-verified and password reset emails cannot be sent.');
await ensureMuemueTree().catch((e) => console.error('family seed:', e.message));
const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`API listening on ${port}`));
setTimeout(() => maintenance().catch((e) => console.error('maintenance:', e.message)), 15000);
setInterval(() => maintenance().catch((e) => console.error('maintenance:', e.message)), 60 * 60 * 1000);
