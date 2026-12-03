import mongoose from 'mongoose';

// Counts AI answers given to free users each day, so spending can be capped.
export default mongoose.model(
  'DailyUsage',
  new mongoose.Schema({ day: { type: String, required: true, unique: true }, aiCalls: { type: Number, default: 0 } })
);
