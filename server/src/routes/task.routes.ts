import { Router } from 'express';
import { createTaskComment, listTaskComments } from '../controllers/comment.controller';
import {
  createTask,
  deleteTask,
  getTask,
  getTaskHistory,
  listTasks,
  updateTask,
} from '../controllers/task.controller';
import { protect } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { createCommentSchema } from '../validators/comment.validator';
import {
  createTaskSchema,
  listTasksSchema,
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

export default router;
