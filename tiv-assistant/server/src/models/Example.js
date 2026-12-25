import mongoose from 'mongoose';

// Native-speaker approved question/answer pairs. The latest 20 go into every prompt.
export default mongoose.model(
  'Example',
  new mongoose.Schema(
    { q: { type: String, required: true, maxlength: 1000 }, a: { type: String, required: true, maxlength: 2000 } },
    { timestamps: true }
  )
);
