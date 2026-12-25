import crypto from 'node:crypto';

const BASE = 'https://api.paystack.co';

async function ps(path, opts = {}) {
  const res = await fetch(BASE + path, {
    ...opts,
    headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(30000),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.status) throw new Error(json.message || `Paystack error ${res.status}`);
  return json.data;
}

export const initTransaction = ({ email, amountKobo, reference, callbackUrl }) =>
  ps('/transaction/initialize', {
    method: 'POST',
    body: JSON.stringify({ email, amount: amountKobo, currency: 'NGN', reference, callback_url: callbackUrl }),
  });

export const verifyTransaction = (reference) => ps(`/transaction/verify/${encodeURIComponent(reference)}`);

// Paystack signs the raw request body with your secret key (HMAC SHA512).
export function validSignature(raw, signature) {
  if (!raw || !signature || !process.env.PAYSTACK_SECRET_KEY) return false;
  const expected = Buffer.from(crypto.createHmac('sha512', process.env.PAYSTACK_SECRET_KEY).update(raw).digest('hex'));
  const given = Buffer.from(String(signature));
  return expected.length === given.length && crypto.timingSafeEqual(expected, given);
}
