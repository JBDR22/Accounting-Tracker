import { Router } from 'express';
import { authController } from '../controllers/auth.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();

// POST /api/auth/register  (public)
router.post('/register', authController.register);

// POST /api/auth/login  (public)
router.post('/login', authController.login);

// GET /api/auth/me  (protected)
router.get('/me', authMiddleware, authController.me);

export default router;
