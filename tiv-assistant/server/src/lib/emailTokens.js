import crypto from 'node:crypto';
import EmailToken from '../models/EmailToken.js';

const hash = (raw) => crypto.createHash('sha256').update(String(raw)).digest('hex');

// Makes a new one-time token (older ones of the same kind stop working). Returns the raw token for the email link.
export async function issueToken(userId, type, ttlMs) {
  const raw = crypto.randomBytes(32).toString('hex');
  await EmailToken.deleteMany({ userId, type });
  await EmailToken.create({ userId, type, tokenHash: hash(raw), expiresAt: new Date(Date.now() + ttlMs) });
  return raw;
}

// Checks a token and uses it up in one step, so a link works only once.
export const consumeToken = (raw, type) =>
  EmailToken.findOneAndDelete({ tokenHash: hash(raw), type, expiresAt: { $gt: new Date() } });

// True if we already sent this kind of email in the last 60 seconds (stops email flooding).
export async function recentlyIssued(userId, type) {
  return !!(await EmailToken.exists({ userId, type, createdAt: { $gt: new Date(Date.now() - 60000) } }));
}
