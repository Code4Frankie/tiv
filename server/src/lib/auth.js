import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';

// Passwords are hashed with scrypt (built into Node), with a random salt per password.
const scrypt = (pw, salt) => new Promise((resolve, reject) => crypto.scrypt(pw, salt, 64, (e, k) => (e ? reject(e) : resolve(k))));

export async function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  return `${salt.toString('hex')}:${(await scrypt(pw, salt)).toString('hex')}`;
}

export async function checkPassword(pw, stored) {
  const [s, k] = String(stored).split(':');
  if (!s || !k) return false;
  const key = await scrypt(pw, Buffer.from(s, 'hex'));
  const known = Buffer.from(k, 'hex');
  return key.length === known.length && crypto.timingSafeEqual(key, known);
}

export const signToken = (user) => jwt.sign({ sub: String(user._id), role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });

export const publicUser = (u) => ({ id: String(u._id), name: u.name, email: u.email, role: u.role });

// Reads "Authorization: Bearer <token>" and sets req.user when it is valid. Never blocks the request.
export async function attachUser(req, _res, next) {
  const h = req.get('authorization') || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : '';
  if (token) {
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      const u = await User.findById(payload.sub).select('name email role disabled passwordChangedAt').lean();
      // A token made before the last password change is no longer valid.
      const stale = u?.passwordChangedAt && payload.iat < Math.floor(+u.passwordChangedAt / 1000);
      if (u && !u.disabled && !stale) req.user = u;
    } catch { /* invalid or expired token: treated as signed out */ }
  }
  next();
}

export const requireAuth = (req, res, next) => (req.user ? next() : res.status(401).json({ error: 'Please sign in.' }));
export const requireAdmin = (req, res, next) =>
  req.user?.role === 'admin' ? next() : res.status(req.user ? 403 : 401).json({ error: req.user ? 'Admins only.' : 'Please sign in as an admin.' });

export const sameSecret = (a, b) => {
  const x = crypto.createHash('sha256').update(String(a)).digest();
  const y = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
};
