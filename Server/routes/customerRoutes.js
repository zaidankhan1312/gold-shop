import express from 'express';
import { protect } from '../middleware/auth.js';
import {
  register,
  login,
  getAllShops,
  getShopById,
  placeOrder,
  getMyOrders,
  getOrderById,
  getNotifications,
  markNotificationRead,
  updateProfile,
  getWhatsAppContact,
} from '../controllers/customerController.js';

const router = express.Router();

// Public routes
router.post('/register', register);
router.post('/login', login);

// Protected routes (require authentication)
router.use(protect);

// Customer profile
router.put('/profile', updateProfile);

// Shops
router.get('/shops', getAllShops);
router.get('/shops/:id', getShopById);
router.get('/shops/:id/whatsapp', getWhatsAppContact);

// Orders
router.post('/orders', placeOrder);
router.get('/orders', getMyOrders);
router.get('/orders/:id', getOrderById);

// Notifications
router.get('/notifications', getNotifications);
router.put('/notifications/:id/read', markNotificationRead);

export default router;