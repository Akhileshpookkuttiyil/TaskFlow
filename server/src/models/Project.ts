import mongoose, { Schema } from 'mongoose';

export const projectStatuses = ['active', 'on-hold', 'completed'] as const;

const projectSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    status: { type: String, enum: projectStatuses, default: 'active', required: true },
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
    members: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true, toJSON: { versionKey: false } }
);

projectSchema.path('members').validate(function (members: mongoose.Types.ObjectId[]) {
  return !members.some((member) => member.equals(this.owner));
}, 'The owner cannot be a member');

export const Project = mongoose.model('Project', projectSchema);
