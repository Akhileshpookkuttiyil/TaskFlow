import type { Request } from 'express';
import type { Types } from 'mongoose';
import { Comment } from '../models/Comment';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';
import type { CreateCommentInput } from '../validators/comment.validator';
import type { TaskParams } from '../validators/task.validator';
import { findAccessibleTask } from './task.controller';

const currentUserId = (req: Request): Types.ObjectId => {
  if (!req.user) throw new ApiError(401, 'UNAUTHORIZED', 'Not authorized');
  return req.user._id;
};

const taskId = (req: Request): string => (req.validated?.params as TaskParams).id;

const commentAuthorPopulate = { path: 'author', select: '_id name email' };

export const listTaskComments = asyncHandler(async (req, res) => {
  const callerId = currentUserId(req);
  const { taskId: accessibleTaskId } = await findAccessibleTask(taskId(req), callerId);

  const comments = await Comment.find({ task: accessibleTaskId })
    .sort({ createdAt: 1, _id: 1 })
    .populate(commentAuthorPopulate);

  res.status(200).json({ success: true, data: { comments } });
});

export const createTaskComment = asyncHandler(async (req, res) => {
  const callerId = currentUserId(req);
  const { content } = req.validated?.body as CreateCommentInput;
  const { taskId: accessibleTaskId } = await findAccessibleTask(taskId(req), callerId);

  const comment = await Comment.create({
    task: accessibleTaskId,
    author: callerId,
    content,
  });

  await comment.populate(commentAuthorPopulate);
  res.status(201).json({ success: true, data: { comment } });
});
