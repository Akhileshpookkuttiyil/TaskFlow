import { z } from 'zod';
import { projectStatuses } from '../models/Project';
import { registerSchema } from './auth.validator';

export const projectParams = z.object({ id: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid project ID') });

export const createProjectSchema = z.strictObject({
  name: z.string().trim().min(1, 'Name is required'),
  description: z.string().trim().optional(),
  status: z.enum(projectStatuses).optional(),
});

export const updateProjectSchema = createProjectSchema.partial()
  .refine((body) => Object.keys(body).length > 0, 'Provide at least one project field');

const positiveInteger = z.string().regex(/^\d+$/).transform(Number).pipe(z.int().positive());

export const listProjectsSchema = z.object({
  search: z.string().trim().optional(),
  status: z.enum(projectStatuses).optional(),
  page: positiveInteger.default(1),
  limit: positiveInteger.pipe(z.number().max(100)).default(20),
}).refine(({ page, limit }) => Number.isSafeInteger((page - 1) * limit), 'Page offset is too large');

export const addMemberSchema = z.strictObject({ email: registerSchema.shape.email });

export type ProjectParams = z.infer<typeof projectParams>;
export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
export type ListProjectsInput = z.infer<typeof listProjectsSchema>;
export type AddMemberInput = z.infer<typeof addMemberSchema>;
