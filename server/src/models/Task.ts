import mongoose, { Schema } from 'mongoose';

export const taskPriorities = ['low', 'medium', 'high'] as const;
export const taskStatuses = ['pending', 'in-progress', 'completed'] as const;

export type TaskPriority = (typeof taskPriorities)[number];
export type TaskStatus = (typeof taskStatuses)[number];

const taskStatusHistoryEntrySchema = new Schema(
  {
    fromStatus: { type: String, enum: taskStatuses, required: true },
    toStatus: { type: String, enum: taskStatuses, required: true },
    changedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    createdAt: { type: Date, required: true, default: Date.now },
  },
  { _id: true, toJSON: { versionKey: false } }
);

const taskAttachmentSchema = new Schema(
  {
    filename: { type: String, required: true, trim: true },
    originalName: { type: String, required: true, trim: true },
    mimeType: { type: String, required: true, trim: true },
    size: { type: Number, required: true, min: 0 },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    uploadedAt: { type: Date, required: true, default: Date.now },
  },
  { _id: true, toJSON: { versionKey: false } }
);

const taskSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, minlength: 1 },
    description: { type: String, default: '', trim: true },
    project: { type: Schema.Types.ObjectId, ref: 'Project', required: true, immutable: true },
    assignee: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
    priority: { type: String, enum: taskPriorities, default: 'medium', required: true },
    status: { type: String, enum: taskStatuses, default: 'pending', required: true },
    dueDate: { type: Date, default: null },
    attachments: {
      type: [taskAttachmentSchema],
      default: [],
    },
    statusHistory: {
      type: [taskStatusHistoryEntrySchema],
      default: [],
      select: false,
    },
  },
  { timestamps: true }
);

taskSchema.set('toJSON', {
  transform(_doc, ret) {
    const serialized = ret as Record<string, unknown>;
    delete serialized.statusHistory;
    delete serialized.__v;
    return serialized;
  },
});

taskSchema.index({ project: 1, createdAt: -1, _id: -1 });
taskSchema.index({ assignee: 1 });

export const Task = mongoose.model('Task', taskSchema);
