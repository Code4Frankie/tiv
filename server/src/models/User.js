import mongoose from 'mongoose';

export default mongoose.model(
  'User',
  new mongoose.Schema(
    {
      name: { type: String, required: true, maxlength: 80 },
      email: { type: String, required: true, unique: true, lowercase: true, maxlength: 254 },
      passwordHash: { type: String, required: true },
      role: { type: String, enum: ['user', 'admin'], default: 'user' },
      disabled: { type: Boolean, default: false },
      emailVerified: { type: Boolean, default: false },
      passwordChangedAt: Date,
      promoDoneAt: Date, // when they finished the New Year data reward words
    },
    { timestamps: true }
  )
);
