import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import publicRoutes from './routes/chat.js';
import adminRoutes from './routes/admin.js';

for (const k of ['MONGODB_URI', 'ANTHROPIC_API_KEY', 'ADMIN_KEY']) {
  if (!process.env[k]) { console.error(`Missing environment variable ${k}`); process.exit(1); }
}

const app = express();
app.set('trust proxy', 1); // Render sits behind a proxy
app.use(helmet());
app.use(cors({ origin: (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',').map((s) => s.trim()) }));

app.get('/api/health', (_req, res) => res.json({ ok: true }));

const limiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: Number(process.env.RATE_LIMIT_PER_HOUR || 40), standardHeaders: true, legacyHeaders: false });
app.use('/api/chat', limiter);
app.use('/api', publicRoutes);
app.use('/api/admin', rateLimit({ windowMs: 15 * 60 * 1000, limit: 200 }), adminRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.status === 400 ? 'Bad request' : 'Server error' });
});

await mongoose.connect(process.env.MONGODB_URI);
await mongoose.model('Entry').syncIndexes();
const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`API listening on ${port}`));
