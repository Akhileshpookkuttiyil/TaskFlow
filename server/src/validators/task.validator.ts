import { z } from 'zod';
import { taskPriorities, taskStatuses } from '../models/Task';

const objectId = (label: string) =>
  z.string().regex(/^[a-f\d]{24}$/i, `Invalid ${label}`);

const dueDateValue = z
  .union([z.iso.datetime({ offset: true, local: true }), z.iso.date()], 'Invalid due date')
  .transform((value) => new Date(value))
  .refine((date) => !Number.isNaN(date.getTime()), 'Invalid due date');

const dateQueryParam = (field: 'dueFrom' | 'dueTo') =>
  z.iso.date(`${field} must be a valid date in YYYY-MM-DD format`);

const positiveInteger = z.string().regex(/^\d+$/).transform(Number).pipe(z.int().positive());

export const taskParams = z.object({
  id: objectId('task ID'),
});

export const taskAttachmentParams = z.object({
  id: objectId('task ID'),
  attachmentId: objectId('attachment ID'),
});

export const createTaskSchema = z.strictObject({
  projectId: objectId('project ID'),
  title: z.string().trim().min(1, 'Title is required'),
  description: z.string().trim().optional(),
  assignee: objectId('assignee ID').nullable().optional(),
  priority: z.enum(taskPriorities).optional(),
  status: z.enum(taskStatuses).optional(),
  dueDate: dueDateValue.nullable().optional(),
});

export const updateTaskSchema = z
  .strictObject({
    title: z.string().trim().min(1, 'Title is required').optional(),
    description: z.string().trim().optional(),
    priority: z.enum(taskPriorities).optional(),
    status: z.enum(taskStatuses).optional(),
    dueDate: dueDateValue.nullable().optional(),
    assignee: objectId('assignee ID').nullable().optional(),
  })
  .refine((body) => Object.keys(body).length > 0, 'Provide at least one task field');

export const listTasksSchema = z
  .object({
    search: z.string().trim().optional(),
    status: z.enum(taskStatuses).optional(),
    priority: z.enum(taskPriorities).optional(),
    projectId: objectId('project ID').optional(),
    assignedToMe: z
      .enum(['true', 'false'])
      .transform((value) => value === 'true')
      .optional(),
    assigneeId: objectId('assignee ID').optional(),
    dueFrom: dateQueryParam('dueFrom').optional(),
    dueTo: dateQueryParam('dueTo').optional(),
    page: positiveInteger.default(1),
    limit: positiveInteger.pipe(z.number().max(100)).default(20),
  })
  .refine(({ page, limit }) => Number.isSafeInteger((page - 1) * limit), 'Page offset is too large')
  .refine(({ dueFrom, dueTo }) => !dueFrom || !dueTo || dueFrom <= dueTo, {
    message: 'dueFrom cannot be after dueTo',
    path: ['dueFrom'],
  });

export type TaskParams = z.infer<typeof taskParams>;
export type TaskAttachmentParams = z.infer<typeof taskAttachmentParams>;
export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type ListTasksInput = z.infer<typeof listTasksSchema>;
