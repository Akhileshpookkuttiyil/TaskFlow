import type { Request } from 'express';
import type { Types } from 'mongoose';
import { Comment } from '../models/Comment';
import { removeUploadedFile } from '../middleware/upload.middleware';
import { Project } from '../models/Project';
import { Task } from '../models/Task';
import { User } from '../models/User';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';
import type {
  AddMemberInput, CreateProjectInput, ListProjectsInput, ProjectParams, UpdateProjectInput,
} from '../validators/project.validator';

const currentUserId = (req: Request) => {
  if (!req.user) throw new ApiError(401, 'UNAUTHORIZED', 'Not authorized');
  return req.user._id;
};

const projectId = (req: Request) => (req.validated?.params as ProjectParams).id;
const visibleTo = (userId: Types.ObjectId) => ({ $or: [{ owner: userId }, { members: userId }] });
const notFound = () => new ApiError(404, 'NOT_FOUND', 'Project not found');

export const createProject = asyncHandler(async (req, res) => {
  const input = req.validated?.body as CreateProjectInput;
  const project = await Project.create({ ...input, owner: currentUserId(req) });
  res.status(201).json({ success: true, data: { project } });
});

export const listProjects = asyncHandler(async (req, res) => {
  const { search, status, page, limit } = req.validated?.query as ListProjectsInput;
  const filter = {
    ...visibleTo(currentUserId(req)),
    ...(status && { status }),
    ...(search && { name: new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') }),
  };
  const [projects, total] = await Promise.all([
    Project.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit),
    Project.countDocuments(filter),
  ]);
  res.status(200).json({ success: true, data: { projects, total, page, limit } });
});

export const getProject = asyncHandler(async (req, res) => {
  const project = await Project.findOne({ _id: projectId(req), ...visibleTo(currentUserId(req)) })
    .populate('owner members', 'name email');
  if (!project) throw notFound();
  res.status(200).json({ success: true, data: { project } });
});

export const updateProject = asyncHandler(async (req, res) => {
  const changes = req.validated?.body as UpdateProjectInput;
  const project = await Project.findOneAndUpdate(
    { _id: projectId(req), owner: currentUserId(req) },
    { $set: changes },
    { returnDocument: 'after', runValidators: true }
  );
  if (!project) throw notFound();
  res.status(200).json({ success: true, data: { project } });
});

export const deleteProject = asyncHandler(async (req, res) => {
  const project = await Project.findOneAndDelete({ _id: projectId(req), owner: currentUserId(req) });
  if (!project) throw notFound();

  const tasks = await Task.find({ project: project._id }).select('_id attachments.filename').lean();
  const taskIds = tasks.map((task) => task._id);
  const filenames = tasks.flatMap((task) =>
    (task.attachments ?? []).map((attachment) => attachment.filename)
  );

  if (taskIds.length > 0) {
    await Comment.deleteMany({ task: { $in: taskIds } });
  }
  await Task.deleteMany({ project: project._id });
  await Promise.all(filenames.map((filename) => removeUploadedFile(filename)));

  res.status(200).json({ success: true, data: { message: 'Project deleted successfully' } });
});

export const addMember = asyncHandler(async (req, res) => {
  const owner = currentUserId(req);
  const filter = { _id: projectId(req), owner };
  if (!(await Project.exists(filter))) throw notFound();

  const { email } = req.validated?.body as AddMemberInput;
  const user = await User.findOne({ email }).select('_id');
  if (!user) throw new ApiError(404, 'NOT_FOUND', 'User not found');
  if (user._id.equals(owner)) {
    throw new ApiError(409, 'OWNER_IS_MEMBER', 'The owner already has access to this project');
  }

  const project = await Project.findOneAndUpdate(filter, { $addToSet: { members: user._id } }, {
    returnDocument: 'after',
  });
  if (!project) throw notFound();
  res.status(200).json({ success: true, data: { project } });
});
