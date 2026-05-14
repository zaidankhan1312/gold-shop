// ============================================================
// routes/customerRoutes.js
// ============================================================
import express from 'express';
import { protect, activeCustomerOnly } from '../middleware/auth.js';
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

// Protected — any logged-in customer
router.use(protect);
router.get('/profile', getProfile);
router.put('/profile', updateProfile);
router.get('/notifications', getNotifications);
router.put('/notifications/:id/read', markNotificationRead);
router.get('/orders', getMyOrders);
router.get('/orders/:id', getOrderById);

// Active & approved customers only
router.get('/shops', activeCustomerOnly, getAllShops);
router.get('/shops/:id', activeCustomerOnly, getShopById);
router.get('/shops/:id/whatsapp', activeCustomerOnly, getWhatsAppContact);
router.post('/orders', activeCustomerOnly, validateOrder, placeOrder);

export default router;
