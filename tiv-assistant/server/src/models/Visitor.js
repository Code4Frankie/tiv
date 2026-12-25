import mongoose from 'mongoose';

// Anonymous device id (random, kept in the browser) and how many free AI answers it has used.
export default mongoose.model(
  'Visitor',
  new mongoose.Schema(
    { visitorId: { type: String, required: true, unique: true }, freeUsed: { type: Number, default: 0 } },
    { timestamps: true }
  )
);
