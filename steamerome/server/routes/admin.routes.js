import { Router } from 'express';
import { requireAuth, requireAdmin } from '../middlewares/auth.js';
import { asyncHandler as run } from '../middlewares/errors.js';
import { dashboard, games, tags, users, changeUser, reports, moderate } from '../controllers/admin.controller.js';

const router = Router();
router.use(requireAuth, requireAdmin);
router.get('/dashboard', run(dashboard));
router.get('/games', run(games));
router.get('/tags', run(tags));
router.get('/users', run(users));
router.patch('/users/:id', run(changeUser));
router.get('/reports', run(reports));
router.patch('/reports/:id', run(moderate));

export default router;