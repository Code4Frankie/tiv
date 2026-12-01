import mongoose from 'mongoose';

export default mongoose.model(
  'Feedback',
  new mongoose.Schema(
    {
      rating: { type: String, enum: ['good', 'bad'], required: true },
      question: { type: String, maxlength: 1000, default: '' },
      answer: { type: String, maxlength: 2000, default: '' },
      correction: { type: String, maxlength: 2000, default: '' },
    },
    { timestamps: true }
  )
);
