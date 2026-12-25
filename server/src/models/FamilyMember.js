import mongoose from 'mongoose';

// Who may see a family tree. The person who started a tree (and admins) are members without a record.
const schema = new mongoose.Schema(
  {
    treeId: { type: mongoose.Schema.Types.ObjectId, required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, required: true },
    userName: { type: String, maxlength: 40, default: '' },
    status: { type: String, enum: ['pending', 'member'], default: 'pending' },
    note: { type: String, maxlength: 200, default: '' }, // what the person wrote when asking to join
  },
  { timestamps: true }
);
schema.index({ treeId: 1, userId: 1 }, { unique: true });
export default mongoose.models.FamilyMember || mongoose.model('FamilyMember', schema);
