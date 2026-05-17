import express from 'express';
import { protect } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { validateRegister, validateOrder } from '../middleware/validate.js';
import {
  register,
  getAllShops,
  getShopById,
  placeOrder,
  getMyOrders,
  getOrderById,
  updateProfile,
  getNotifications,
  markNotificationRead,
  getWhatsAppContact,
  getProfile,  
} from '../controllers/customerController.js';

const router = express.Router();

// Public
router.post('/register', authLimiter, validateRegister, register);

// Protected — any logged-in user can access these
router.use(protect);
router.get('/profile', getProfile);
router.put('/profile', updateProfile);
router.get('/notifications', getNotifications);
router.put('/notifications/:id/read', markNotificationRead);
router.get('/orders', getMyOrders);
router.get('/orders/:id', getOrderById);
router.get('/shops', getAllShops);
router.get('/shops/:id', getShopById);
router.get('/shops/:id/whatsapp', getWhatsAppContact);

// Place order - any logged-in user can order (customer, admin, super_admin)
router.post('/orders', validateOrder, placeOrder);

export default router;