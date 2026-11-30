import { Router } from 'express';
import { register, login, logout, me, updateProfile, updateAvatar, resetAvatar, updateAvatarColor } from '../controllers/auth.controller.js';
import { requireAuth } from '../middlewares/auth.js';
import { asyncHandler as run } from '../middlewares/errors.js';

const router = Router();
router.post('/register', run(register));
router.post('/login', run(login));
router.post('/logout', logout);
router.get('/me', requireAuth, me);
router.put('/me', requireAuth, run(updateProfile));
router.put('/me/avatar', requireAuth, run(updateAvatar));
router.delete('/me/avatar', requireAuth, run(resetAvatar));
router.put('/me/avatar-color', requireAuth, run(updateAvatarColor));

export default router;