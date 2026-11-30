import { Router } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { requireAuth, requireAdmin } from '../middlewares/auth.js';
import { asyncHandler as run } from '../middlewares/errors.js';
import {
    listSuggestions, createSuggestion, voteSuggestion, listComments, createComment,
    updateSuggestionStatus, hideSuggestion, hideComment,
} from '../controllers/forum.controller.js';

const router = Router();
// La lectura es pública; con una sesión válida mostramos los votos del visitante.
async function optionalAuth(req, res, next) {
    try {
        const token = req.cookies?.accessToken;
        if (token) {
            const payload = jwt.verify(token, process.env.JWT_SECRET);
            const user = await User.findById(payload.id);
            if (user?.status === 'active') req.user = user;
        }
    } catch { /* Invitado o cookie antigua: permitimos lectura. */ }
    next();
}
router.get('/suggestions', run(optionalAuth), run(listSuggestions));
router.post('/suggestions', requireAuth, run(createSuggestion));
router.post('/suggestions/:id/vote', requireAuth, run(voteSuggestion));
router.get('/suggestions/:id/comments', run(listComments));
router.post('/suggestions/:id/comments', requireAuth, run(createComment));
router.patch('/suggestions/:id/status', requireAuth, requireAdmin, run(updateSuggestionStatus));
router.delete('/suggestions/:id', requireAuth, run(hideSuggestion));
router.delete('/comments/:id', requireAuth, run(hideComment));
export default router;