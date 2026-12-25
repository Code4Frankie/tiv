import mongoose from 'mongoose';

// How much one visitor (device) or member used the chat on one day. Old days delete themselves after 3 days.
const schema = new mongoose.Schema({
  key: { type: String, required: true },
  day: { type: String, required: true },
  messages: { type: Number, default: 0 },
  ai: { type: Number, default: 0 },
  at: { type: Date, default: Date.now },
});
schema.index({ key: 1, day: 1 }, { unique: true });
schema.index({ at: 1 }, { expireAfterSeconds: 3 * 86400 });

export default mongoose.model('ActorUsage', schema);
