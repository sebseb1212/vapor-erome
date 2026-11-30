import { Router } from 'express';
import { listTags, createTag, updateTag } from '../controllers/tag.controller.js';
import { requireAuth, requireAdmin } from '../middlewares/auth.js';
import { asyncHandler as run } from '../middlewares/errors.js';

const router = Router();
router.get('/', run(listTags));
router.post('/', requireAuth, requireAdmin, run(createTag));
router.put('/:id', requireAuth, requireAdmin, run(updateTag));

export default router;