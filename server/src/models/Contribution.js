import mongoose from 'mongoose';

// A word and meaning suggested by visitors or members. Each distinct contributor who suggests (or agrees with)
// the same word and meaning is one "match". Suggestions with the fewest matches are dropped.
const schema = new mongoose.Schema(
  {
    tiv: { type: String, required: true, maxlength: 60 },
    english: { type: String, required: true, maxlength: 120 },
    kTiv: { type: String, required: true, index: true },
    kEn: { type: String, required: true },
    contributors: [{ _id: false, key: String, name: String, via: String, at: { type: Date, default: Date.now } }], // via: 'submit' (typed the word) or 'agree' (clicked That is right)
    count: { type: Number, default: 1 },
    status: { type: String, enum: ['pending', 'accepted', 'rejected', 'expired'], default: 'pending', index: true },
    reason: { type: String, default: '' },
  },
  { timestamps: true }
);
// Only one pending suggestion per word + meaning.
schema.index({ kTiv: 1, kEn: 1 }, { unique: true, partialFilterExpression: { status: 'pending' } });

export default mongoose.model('Contribution', schema);
