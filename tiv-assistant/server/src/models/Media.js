import mongoose from 'mongoose';

// Photos and voice notes shared in the discussion, stored in MongoDB (small files only).
export default mongoose.model(
  'Media',
  new mongoose.Schema(
    {
      ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
      kind: { type: String, enum: ['image', 'audio'], required: true },
      mime: { type: String, required: true },
      size: { type: Number, required: true },
      data: { type: Buffer, required: true },
      attached: { type: Boolean, default: false },
    },
    { timestamps: true }
  )
);
