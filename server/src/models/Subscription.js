import mongoose from 'mongoose';

// One pass per account. Buying again adds days.
export default mongoose.model(
  'Subscription',
  new mongoose.Schema(
    {
      userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
      email: { type: String, default: '' },
      expiresAt: { type: Date, required: true },
    },
    { timestamps: true }
  )
);
