import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    kind: { type: String, enum: ['topic', 'reply'], required: true },
    topicId: { type: mongoose.Schema.Types.ObjectId, index: true }, // replies point to their topic
    title: { type: String, maxlength: 120, default: '' },
    body: { type: String, required: true, maxlength: 2000 },
    authorKey: { type: String, required: true },
    authorName: { type: String, required: true, maxlength: 40 },
    authorRole: { type: String, enum: ['visitor', 'member', 'admin'], default: 'visitor' },
    media: [{ _id: false, id: mongoose.Schema.Types.ObjectId, kind: String }],
    likes: { type: [String], default: [] },
    likeCount: { type: Number, default: 0 },
    reports: { type: [String], default: [] },
    status: { type: String, enum: ['visible', 'hidden', 'deleted'], default: 'visible' },
    replyCount: { type: Number, default: 0 },
    lastActivityAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);
schema.index({ kind: 1, status: 1, lastActivityAt: -1 });
schema.index({ topicId: 1, createdAt: 1 });

export default mongoose.model('Post', schema);
