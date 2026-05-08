import express from 'express';
import { login, getCurrentUser } from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// Public routes
router.post('/login', login);

// Private routes (require authentication)
router.get('/me', protect, getCurrentUser);

export default router;