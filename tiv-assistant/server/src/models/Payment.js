import mongoose from 'mongoose';

export default mongoose.model(
  'Payment',
  new mongoose.Schema(
    {
      reference: { type: String, required: true, unique: true },
      userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
      email: { type: String, required: true },
      amountKobo: { type: Number, required: true },
      days: { type: Number, required: true },
      status: { type: String, enum: ['pending', 'paid'], default: 'pending' },
      paidAt: Date,
    },
    { timestamps: true }
  )
);
