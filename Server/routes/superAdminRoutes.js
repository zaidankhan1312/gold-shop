// ============================================================
// routes/superAdminRoutes.js
// ============================================================
import express from 'express';
import { protect, superAdminOnly } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import { uploadLimiter } from '../middleware/rateLimit.js';
import { validateCreateAdmin, validatePriceDifference } from '../middleware/validate.js';
import {
  getDashboard,
  updatePriceDifference,
  updateSilverPriceDifference,
  getAllPrices,
  updateCurrency,
  createAdmin,
  getAllAdmins,
  getAdminById,
  updateAdmin,
  deleteAdmin,
  toggleAdminStatus,
  getAnalytics,
  getAllOrders,
  getAllCustomers,
  uploadPicture,
  getPictures,
  deletePicture,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  updateProfile,updateOrderStatus,
  updateCustomerStatus,
  
  
} from '../controllers/superAdminController.js';

const router = express.Router();
router.use(protect, superAdminOnly);

// Dashboard
router.get('/dashboard', getDashboard);

// Price management
router.get('/all-prices', getAllPrices);
router.put('/price-difference', updatePriceDifference);
router.put('/silver-price-difference', updateSilverPriceDifference);
router.put('/currency/:currency', updateCurrency);

// Admin (shop) management
router.post('/admins', validateCreateAdmin, createAdmin);
router.get('/admins', getAllAdmins);
router.get('/admins/:id', getAdminById);
router.put('/admins/:id', updateAdmin);
router.delete('/admins/:id', deleteAdmin);
router.patch('/admins/:id/toggle-status', toggleAdminStatus);

// System analytics
router.get('/analytics', getAnalytics);

// All orders & customers (system-wide view)
router.get('/orders', getAllOrders);
router.get('/customers', getAllCustomers);
router.patch('/orders/:id/status',    updateOrderStatus);
router.patch('/customers/:id/status', updateCustomerStatus);

// Media
router.post('/pictures', uploadLimiter, upload.single('image'), uploadPicture);
router.get('/pictures', getPictures);
router.delete('/pictures/:id', deletePicture);

// Notifications
router.get('/notifications', getNotifications);
router.put('/notifications/:id/read', markNotificationRead);
router.put('/notifications/read-all', markAllNotificationsRead);

// Profile
router.put('/profile', updateProfile);

export default router;