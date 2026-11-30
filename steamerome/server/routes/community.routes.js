import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.js';
import { asyncHandler as run } from '../middlewares/errors.js';
import { listComments, addComment, voteReview, myFavorites, addFavorite, removeFavorite, myReviews, reportContent } from '../controllers/community.controller.js';

const router = Router();
router.get('/reviews/:id/comments', run(listComments));
router.post('/reviews/:id/comments', requireAuth, run(addComment));
router.post('/reviews/:id/vote', requireAuth, run(voteReview));
router.get('/users/me/favorites', requireAuth, run(myFavorites));
router.get('/users/me/reviews', requireAuth, run(myReviews));
router.post('/favorites/:gameId', requireAuth, run(addFavorite));
router.delete('/favorites/:gameId', requireAuth, run(removeFavorite));
router.post('/reports', requireAuth, run(reportContent));

export default router;