import { z } from 'zod';

export const createCommentSchema = z.strictObject({
  content: z.string().trim().min(1, 'Comment content is required'),
});

export type CreateCommentInput = z.infer<typeof createCommentSchema>;
