import { Router } from 'express';
import { createTaskComment, listTaskComments } from '../controllers/comment.controller';
import {
  createTask,
  deleteTask,
  deleteTaskAttachment,
  downloadTaskAttachment,
  getTask,
  getTaskHistory,
  listTasks,
  updateTask,
  uploadTaskAttachment,
} from '../controllers/task.controller';
import { protect } from '../middleware/auth.middleware';
import { uploadTaskFile } from '../middleware/upload.middleware';
import { validate } from '../middleware/validate.middleware';
import { createCommentSchema } from '../validators/comment.validator';
import {
  createTaskSchema,
  listTasksSchema,
  taskAttachmentParams,
  taskParams,
  updateTaskSchema,
} from '../validators/task.validator';

const router = Router();

router.use(protect);
router.post('/', validate(createTaskSchema), createTask);
router.get('/', validate({ query: listTasksSchema }), listTasks);
router.get('/:id', validate({ params: taskParams }), getTask);
router.patch('/:id', validate({ params: taskParams, body: updateTaskSchema }), updateTask);
router.delete('/:id', validate({ params: taskParams }), deleteTask);
router.get('/:id/history', validate({ params: taskParams }), getTaskHistory);
router.get('/:id/comments', validate({ params: taskParams }), listTaskComments);
router.post(
  '/:id/comments',
  validate({ params: taskParams, body: createCommentSchema }),
  createTaskComment
);
router.post(
  '/:id/attachments',
  validate({ params: taskParams }),
  uploadTaskFile.single('file'),
  uploadTaskAttachment
);
router.get(
  '/:id/attachments/:attachmentId/download',
  validate({ params: taskAttachmentParams }),
  downloadTaskAttachment
);
router.delete(
  '/:id/attachments/:attachmentId',
  validate({ params: taskAttachmentParams }),
  deleteTaskAttachment
);

export default router;
