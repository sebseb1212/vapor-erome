import { Router } from 'express';
import { createReview, updateReview, deleteReview } from '../controllers/review.controller.js';
import { requireAuth } from '../middlewares/auth.js';
import { asyncHandler as run } from '../middlewares/errors.js';

const router = Router();
router.post('/', requireAuth, run(createReview));
router.put('/:id', requireAuth, run(updateReview));
router.delete('/:id', requireAuth, run(deleteReview));

export default router;