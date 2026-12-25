import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, maxlength: 80 },
    slug: { type: String, required: true, unique: true, maxlength: 60 },
    place: { type: String, maxlength: 120, default: '' },
    about: { type: String, maxlength: 600, default: '' },
    rootId: { type: mongoose.Schema.Types.ObjectId },
    ownerId: { type: mongoose.Schema.Types.ObjectId, index: true }, // the member who started it (null for the built-in tree)
    ownerName: { type: String, maxlength: 40, default: '' },
  },
  { timestamps: true }
);
export default mongoose.models.FamilyTree || mongoose.model('FamilyTree', schema);
