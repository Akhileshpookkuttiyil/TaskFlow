import mongoose, { Schema } from 'mongoose';

const commentSchema = new Schema(
  {
    task: { type: Schema.Types.ObjectId, ref: 'Task', required: true, immutable: true },
    author: { type: Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
    content: { type: String, required: true, trim: true, minlength: 1 },
  },
  { timestamps: true, toJSON: { versionKey: false } }
);

commentSchema.index({ task: 1, createdAt: 1, _id: 1 });

export const Comment = mongoose.model('Comment', commentSchema);
