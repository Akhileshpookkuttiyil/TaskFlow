import { Router } from 'express';
import { addMember, createProject, deleteProject, getProject, listProjects, updateProject } from '../controllers/project.controller';
import { protect } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { addMemberSchema, createProjectSchema, listProjectsSchema, projectParams, updateProjectSchema } from '../validators/project.validator';

const router = Router();

router.use(protect);
router.post('/', validate(createProjectSchema), createProject);
router.get('/', validate({ query: listProjectsSchema }), listProjects);
router.get('/:id', validate({ params: projectParams }), getProject);
router.patch('/:id', validate({ params: projectParams, body: updateProjectSchema }), updateProject);
router.delete('/:id', validate({ params: projectParams }), deleteProject);
router.post('/:id/members', validate({ params: projectParams, body: addMemberSchema }), addMember);

export default router;
