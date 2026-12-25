import mongoose from 'mongoose';

// One person in a family tree. Children point to their father (and mother); a wife points to her husband.
const schema = new mongoose.Schema(
  {
    treeId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    fullName: { type: String, required: true, maxlength: 80 },
    gender: { type: String, enum: ['male', 'female'], required: true },
    relation: { type: String, enum: ['blood', 'spouse'], default: 'blood' },
    fatherId: { type: mongoose.Schema.Types.ObjectId, default: null },
    motherId: { type: mongoose.Schema.Types.ObjectId, default: null },
    spouseOf: { type: mongoose.Schema.Types.ObjectId, default: null },
    birthYear: { type: Number, default: null },
    deathYear: { type: Number, default: null },
    deceased: { type: Boolean, default: false },
    bio: { type: String, maxlength: 600, default: '' },
    addedBy: { type: mongoose.Schema.Types.ObjectId, default: null },
    addedByName: { type: String, maxlength: 40, default: '' },
  },
  { timestamps: true }
);
export default mongoose.models.Person || mongoose.model('Person', schema);
