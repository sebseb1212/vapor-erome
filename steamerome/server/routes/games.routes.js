import { Router } from 'express';
import { listGames, getGame, createGame, updateGame, disableGame } from '../controllers/game.controller.js';
import { listForGame } from '../controllers/review.controller.js';
import { requireAuth, requireAdmin } from '../middlewares/auth.js';
import { asyncHandler as run } from '../middlewares/errors.js';

const router = Router();
router.get('/', run(listGames));
router.get('/:id/reviews', run(listForGame));
router.get('/:id', run(getGame));
router.post('/', requireAuth, requireAdmin, run(createGame));
router.put('/:id', requireAuth, requireAdmin, run(updateGame));
router.delete('/:id', requireAuth, requireAdmin, run(disableGame));

export default router;