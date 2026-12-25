import mongoose from 'mongoose';

const entrySchema = new mongoose.Schema(
  {
    tiv: { type: String, required: true },
    english: { type: String, required: true },
    pos: { type: String, default: '' },
    source: { type: String, default: '' },
    verified: { type: Boolean, default: false },
    // search fields, filled by entryFields()
    kTiv: { type: String, required: true, index: true },
    kEn: { type: String, required: true },
    tivWords: { type: [String], index: true },
    enWords: { type: [String], index: true },
  },
  { timestamps: true }
);
entrySchema.index({ kTiv: 1, kEn: 1 }, { unique: true });

export default mongoose.model('Entry', entrySchema);
