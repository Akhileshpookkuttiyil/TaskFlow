import fs from 'node:fs/promises';
import path from 'node:path';
import type { Request } from 'express';
import { Types } from 'mongoose';
import { removeUploadedFile, resolveUploadPath } from '../middleware/upload.middleware';
import { Comment } from '../models/Comment';
import { Project } from '../models/Project';
import { Task } from '../models/Task';
import { User } from '../models/User';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';
import type {
  CreateTaskInput,
  ListTasksInput,
  TaskAttachmentParams,
  TaskParams,
  UpdateTaskInput,
} from '../validators/task.validator';

const currentUserId = (req: Request): Types.ObjectId => {
  if (!req.user) throw new ApiError(401, 'UNAUTHORIZED', 'Not authorized');
  return req.user._id;
};

const taskId = (req: Request): string => (req.validated?.params as TaskParams).id;
const visibleTo = (userId: Types.ObjectId) => ({ $or: [{ owner: userId }, { members: userId }] });
const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const taskNotFound = () => new ApiError(404, 'NOT_FOUND', 'Task not found');
const projectNotFound = () => new ApiError(404, 'NOT_FOUND', 'Project not found');

const publicUserSelect = '_id name email';
const MAX_STATUS_UPDATE_ATTEMPTS = 10;

const taskPopulate = [
  { path: 'project', select: '_id name' },
  { path: 'assignee', select: publicUserSelect },
  { path: 'createdBy', select: publicUserSelect },
  { path: 'attachments.uploadedBy', select: publicUserSelect },
];

const statusHistoryPopulate = {
  path: 'statusHistory.changedBy',
  select: publicUserSelect,
};

interface ProjectAccessDoc {
  _id: Types.ObjectId;
  owner: Types.ObjectId;
  members: Types.ObjectId[];
}

const isProjectOwner = (project: ProjectAccessDoc, userId: Types.ObjectId): boolean =>
  project.owner.equals(userId);

const isProjectMember = (project: ProjectAccessDoc, userId: Types.ObjectId): boolean =>
  project.members.some((memberId) => memberId.equals(userId));

const isProjectParticipant = (project: ProjectAccessDoc, userId: Types.ObjectId): boolean =>
  isProjectOwner(project, userId) || isProjectMember(project, userId);

const canManageAttachments = (
  project: ProjectAccessDoc,
  task: { createdBy: Types.ObjectId; assignee?: Types.ObjectId | null },
  userId: Types.ObjectId
): boolean =>
  isProjectOwner(project, userId) ||
  task.createdBy.equals(userId) ||
  (task.assignee !== null && task.assignee !== undefined && task.assignee.equals(userId));

export const findAccessibleTask = async (
  requestedTaskId: string,
  callerId: Types.ObjectId
): Promise<{ taskId: Types.ObjectId; project: ProjectAccessDoc }> => {
  const task = await Task.findById(requestedTaskId).select('_id project');
  if (!task) throw taskNotFound();

  const project = await Project.findById(task.project).select('owner members');
  if (!project || !isProjectParticipant(project, callerId)) throw taskNotFound();

  return { taskId: task._id, project };
};

const assertValidAssignee = async (
  project: ProjectAccessDoc,
  assigneeId: string
): Promise<Types.ObjectId> => {
  const assigneeObjectId = new Types.ObjectId(assigneeId);
  if (!isProjectParticipant(project, assigneeObjectId)) {
    throw new ApiError(
      400,
      'INVALID_ASSIGNEE',
      'Assignee must be the project owner or a project member'
    );
  }

  const userExists = await User.exists({ _id: assigneeObjectId });
  if (!userExists) {
    throw new ApiError(
      400,
      'INVALID_ASSIGNEE',
      'Assignee must be an existing project owner or project member'
    );
  }

  return assigneeObjectId;
};

export const createTask = asyncHandler(async (req, res) => {
  const callerId = currentUserId(req);
  const { projectId, title, description, assignee, priority, status, dueDate } =
    req.validated?.body as CreateTaskInput;

  const project = await Project.findOne({ _id: projectId, ...visibleTo(callerId) }).select(
    'owner members'
  );
  if (!project) throw projectNotFound();

  const resolvedAssignee =
    assignee === undefined || assignee === null
      ? null
      : await assertValidAssignee(project, assignee);

  const task = await Task.create({
    title,
    ...(description !== undefined && { description }),
    project: project._id,
    assignee: resolvedAssignee,
    createdBy: callerId,
    ...(priority !== undefined && { priority }),
    ...(status !== undefined && { status }),
    ...(dueDate !== undefined && { dueDate }),
  });

  await task.populate(taskPopulate);
  res.status(201).json({ success: true, data: { task } });
});

export const listTasks = asyncHandler(async (req, res) => {
  const callerId = currentUserId(req);
  const {
    search,
    status,
    priority,
    projectId,
    assignedToMe,
    assigneeId,
    dueFrom,
    dueTo,
    page,
    limit,
  } = req.validated?.query as ListTasksInput;

  const accessibleProjects = await Project.find(visibleTo(callerId)).select('_id').lean();
  const accessibleProjectIds = accessibleProjects.map((project) => project._id);

  if (accessibleProjectIds.length === 0) {
    res.status(200).json({ success: true, data: { tasks: [], total: 0, page, limit } });
    return;
  }

  let projectFilter: Types.ObjectId | { $in: Types.ObjectId[] } = { $in: accessibleProjectIds };
  if (projectId) {
    const requestedProjectId = new Types.ObjectId(projectId);
    const hasAccess = accessibleProjectIds.some((id) => id.equals(requestedProjectId));
    if (!hasAccess) {
      res.status(200).json({ success: true, data: { tasks: [], total: 0, page, limit } });
      return;
    }
    projectFilter = requestedProjectId;
  }

  let assigneeFilter: Types.ObjectId | undefined;
  if (assignedToMe) {
    assigneeFilter = callerId;
  }
  if (assigneeId) {
    const requestedAssigneeId = new Types.ObjectId(assigneeId);
    if (assigneeFilter && !assigneeFilter.equals(requestedAssigneeId)) {
      res.status(200).json({ success: true, data: { tasks: [], total: 0, page, limit } });
      return;
    }
    assigneeFilter = requestedAssigneeId;
  }

  const dueDateFilter: { $gte?: Date; $lte?: Date } = {};
  if (dueFrom) {
    dueDateFilter.$gte = new Date(`${dueFrom}T00:00:00.000Z`);
  }
  if (dueTo) {
    dueDateFilter.$lte = new Date(`${dueTo}T23:59:59.999Z`);
  }

  const filter = {
    project: projectFilter,
    ...(status && { status }),
    ...(priority && { priority }),
    ...(assigneeFilter && { assignee: assigneeFilter }),
    ...(search && { title: new RegExp(escapeRegExp(search), 'i') }),
    ...((dueFrom || dueTo) && { dueDate: dueDateFilter }),
  };

  const [tasks, total] = await Promise.all([
    Task.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate(taskPopulate),
    Task.countDocuments(filter),
  ]);

  res.status(200).json({ success: true, data: { tasks, total, page, limit } });
});

export const getTask = asyncHandler(async (req, res) => {
  const callerId = currentUserId(req);
  const task = await Task.findById(taskId(req));
  if (!task) throw taskNotFound();

  const project = await Project.findById(task.project).select('owner members');
  if (!project || !isProjectParticipant(project, callerId)) throw taskNotFound();

  await task.populate(taskPopulate);
  res.status(200).json({ success: true, data: { task } });
});

export const getTaskHistory = asyncHandler(async (req, res) => {
  const callerId = currentUserId(req);
  const { taskId: accessibleTaskId } = await findAccessibleTask(taskId(req), callerId);

  const task = await Task.findById(accessibleTaskId)
    .select('statusHistory')
    .populate(statusHistoryPopulate);
  if (!task) throw taskNotFound();

  const history = [...(task.statusHistory ?? [])].sort(
    (a, b) => a.createdAt.getTime() - b.createdAt.getTime()
  );

  res.status(200).json({ success: true, data: { history } });
});

export const updateTask = asyncHandler(async (req, res) => {
  const callerId = currentUserId(req);
  const requestedTaskId = taskId(req);
  const changes = req.validated?.body as UpdateTaskInput;

  const submittedFields = Object.entries(changes)
    .filter(([, value]) => value !== undefined)
    .map(([key]) => key as keyof UpdateTaskInput);

  const hasNonStatusField = submittedFields.some((field) => field !== 'status');
  const hasStatusField = submittedFields.includes('status');
  const maxAttempts = hasStatusField ? MAX_STATUS_UPDATE_ATTEMPTS : 1;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const task = await Task.findById(requestedTaskId);
    if (!task) throw taskNotFound();

    const project = await Project.findById(task.project).select('owner members');
    if (!project || !isProjectParticipant(project, callerId)) throw taskNotFound();

    const isOwner = isProjectOwner(project, callerId);
    const isCreator = task.createdBy.equals(callerId);
    const isCurrentAssignee =
      task.assignee !== null && task.assignee !== undefined && task.assignee.equals(callerId);

    const canEditAllFields = isOwner || isCreator;
    const canEditStatus = canEditAllFields || isCurrentAssignee;

    if (hasNonStatusField && !canEditAllFields) {
      throw new ApiError(403, 'FORBIDDEN', 'You do not have permission to update these task fields');
    }

    if (hasStatusField && !canEditStatus) {
      throw new ApiError(403, 'FORBIDDEN', 'You do not have permission to update task status');
    }

    const updateFields: Record<string, unknown> = {};
    if (changes.title !== undefined) updateFields.title = changes.title;
    if (changes.description !== undefined) updateFields.description = changes.description;
    if (changes.priority !== undefined) updateFields.priority = changes.priority;
    if (changes.status !== undefined) updateFields.status = changes.status;
    if (changes.dueDate !== undefined) updateFields.dueDate = changes.dueDate;
    if (changes.assignee !== undefined) {
      updateFields.assignee =
        changes.assignee === null ? null : await assertValidAssignee(project, changes.assignee);
    }

    const filter: Record<string, unknown> = { _id: task._id };
    const updateDoc: Record<string, unknown> = { $set: updateFields };

    if (changes.status !== undefined) {
      filter.status = task.status;
      if (!canEditAllFields) {
        filter.assignee = callerId;
      }

      if (changes.status !== task.status) {
        updateDoc.$push = {
          statusHistory: {
            fromStatus: task.status,
            toStatus: changes.status,
            changedBy: callerId,
            createdAt: new Date(),
          },
        };
      }
    }

    const updatedTask = await Task.findOneAndUpdate(filter, updateDoc, {
      returnDocument: 'after',
      runValidators: true,
    }).populate(taskPopulate);

    if (updatedTask) {
      res.status(200).json({ success: true, data: { task: updatedTask } });
      return;
    }

    if (!hasStatusField) {
      throw taskNotFound();
    }
  }

  if (!(await Task.exists({ _id: requestedTaskId }))) {
    throw taskNotFound();
  }

  throw new ApiError(409, 'CONFLICT', 'Task status changed concurrently; please retry');
});

export const deleteTask = asyncHandler(async (req, res) => {
  const callerId = currentUserId(req);
  const { taskId: accessibleTaskId, project } = await findAccessibleTask(taskId(req), callerId);

  if (!isProjectOwner(project, callerId)) {
    throw new ApiError(403, 'FORBIDDEN', 'Only the project owner can delete tasks');
  }

  const deletedTask = await Task.findOneAndDelete({ _id: accessibleTaskId }).select(
    'attachments.filename'
  );
  if (!deletedTask) throw taskNotFound();

  await Comment.deleteMany({ task: accessibleTaskId });
  await Promise.all(
    (deletedTask.attachments ?? []).map((attachment) => removeUploadedFile(attachment.filename))
  );

  res.status(200).json({ success: true, data: { message: 'Task deleted successfully' } });
});

export const uploadTaskAttachment = asyncHandler(async (req, res) => {
  const file = req.file;
  if (!file) {
    throw new ApiError(400, 'FILE_REQUIRED', 'Please choose a file to upload');
  }

  let saved = false;
  let task;

  try {
    const callerId = currentUserId(req);
    task = await Task.findById(taskId(req));
    if (!task) throw taskNotFound();

    const project = await Project.findById(task.project).select('owner members');
    if (!project || !isProjectParticipant(project, callerId)) throw taskNotFound();

    if (!canManageAttachments(project, task, callerId)) {
      throw new ApiError(
        403,
        'FORBIDDEN',
        'You do not have permission to upload attachments to this task'
      );
    }

    task.attachments.push({
      filename: file.filename,
      originalName: file.originalname.trim() || file.filename,
      mimeType: file.mimetype,
      size: file.size,
      uploadedBy: callerId,
      uploadedAt: new Date(),
    });

    await task.save();
    saved = true;
  } catch (error) {
    if (!saved) {
      await removeUploadedFile(file.filename);
    }
    throw error;
  }

  await task.populate(taskPopulate);
  const attachment = task.attachments[task.attachments.length - 1];
  res.status(201).json({ success: true, data: { attachment } });
});

export const downloadTaskAttachment = asyncHandler(async (req, res) => {
  const callerId = currentUserId(req);
  const { id, attachmentId } = req.validated?.params as TaskAttachmentParams;

  const task = await Task.findById(id);
  if (!task) throw taskNotFound();

  const project = await Project.findById(task.project).select('owner members');
  if (!project || !isProjectParticipant(project, callerId)) throw taskNotFound();

  const attachment = task.attachments.id(attachmentId);
  if (!attachment) {
    throw new ApiError(404, 'NOT_FOUND', 'Attachment not found');
  }

  const safeFilename = path.basename(attachment.filename);
  const filePath = resolveUploadPath(safeFilename);
  try {
    await fs.access(filePath);
  } catch {
    throw new ApiError(404, 'NOT_FOUND', 'Attachment file not found on server');
  }

  res.download(filePath, attachment.originalName);
});

export const deleteTaskAttachment = asyncHandler(async (req, res) => {
  const callerId = currentUserId(req);
  const { id, attachmentId } = req.validated?.params as TaskAttachmentParams;

  const task = await Task.findById(id);
  if (!task) throw taskNotFound();

  const project = await Project.findById(task.project).select('owner members');
  if (!project || !isProjectParticipant(project, callerId)) throw taskNotFound();

  const attachment = task.attachments.id(attachmentId);
  if (!attachment) {
    throw new ApiError(404, 'NOT_FOUND', 'Attachment not found');
  }

  const isUploader = attachment.uploadedBy.equals(callerId);
  if (!canManageAttachments(project, task, callerId) && !isUploader) {
    throw new ApiError(403, 'FORBIDDEN', 'You do not have permission to delete this attachment');
  }

  const storedFilename = attachment.filename;
  attachment.deleteOne();
  await task.save();

  await removeUploadedFile(storedFilename);

  res.status(200).json({ success: true, data: { message: 'Attachment deleted successfully' } });
});
