import Payment from '../models/Payment.js';
import Subscription from '../models/Subscription.js';
import { verifyTransaction } from './paystack.js';

// Confirms a payment with Paystack and extends the pass. Safe to call twice (webhook + browser return).
export async function activatePayment(reference) {
  const pay = await Payment.findOne({ reference });
  if (!pay) throw new Error('Unknown payment reference');
  const data = await verifyTransaction(reference);
  if (data.status !== 'success') return { status: data.status };
  if (data.amount !== pay.amountKobo || data.currency !== 'NGN') throw new Error('Payment amount does not match');

  const claimed = await Payment.findOneAndUpdate({ reference, status: 'pending' }, { status: 'paid', paidAt: new Date() });
  if (claimed) {
    const now = new Date();
    const existing = await Subscription.findOne({ userId: pay.userId }).lean();
    const from = existing && existing.expiresAt > now ? existing.expiresAt : now;
    const expiresAt = new Date(from.getTime() + pay.days * 86400000);
    await Subscription.updateOne({ userId: pay.userId }, { $set: { expiresAt, email: pay.email } }, { upsert: true });
  }
  return { status: 'success' };
}
