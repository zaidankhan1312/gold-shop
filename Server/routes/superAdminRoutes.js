// ============================================================
// routes/superAdminRoutes.js
// ============================================================
import express from 'express';
import { protect, superAdminOnly } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import { uploadLimiter } from '../middleware/rateLimit.js';
import { validateCreateAdmin } from '../middleware/validate.js';

import {
  getLivePriceStream,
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
  updateProfile,
  updateOrderStatus,
  updateCustomerStatus,
  getMyOrders,
  deleteOrder,
  getMyCustomers,
  trustCustomerForSA,
  flagCustomerForSA
} from '../controllers/superAdminController.js';

const router = express.Router();

router.get(
  '/prices/stream',
  protect,
  superAdminOnly,
  (req, res, next) => {
    // Prevent reverse proxies from buffering
    res.setHeader('X-Accel-Buffering', 'no');
    res.setHeader('Cache-Control', 'no-transform');
    next();
  },
  getLivePriceStream
);

router.use(protect, superAdminOnly);

// ── Dashboard ─────────────────────────────────────
router.get('/dashboard', getDashboard);

// ── Price Management ──────────────────────────────

router.get('/all-prices', getAllPrices);
router.put('/price-difference', updatePriceDifference);
router.put('/silver-price-difference', updateSilverPriceDifference);
router.put('/currency/:currency', updateCurrency);

// ── Admin Management ──────────────────────────────
router.post('/admins', validateCreateAdmin, createAdmin);
router.get('/admins', getAllAdmins);
router.get('/admins/:id', getAdminById);
router.put('/admins/:id', updateAdmin);
router.delete('/admins/:id', deleteAdmin);
router.patch('/admins/:id/toggle-status', toggleAdminStatus);

// ── Analytics ─────────────────────────────────────
router.get('/analytics', getAnalytics);

// ── Orders ────────────────────────────────────────
router.get('/orders/my', getMyOrders); 
router.get('/orders', getAllOrders);
router.patch('/orders/:id/status', updateOrderStatus);
router.delete('/orders/:id', deleteOrder); 

// ── Customers ─────────────────────────────────────
router.get('/customers/my', getMyCustomers);
router.get('/customers', getAllCustomers);
router.patch('/customers/:id/status', updateCustomerStatus);

// ── Pictures ──────────────────────────────────────
router.post(
  '/pictures',
  uploadLimiter,
  upload.single('image'),
  uploadPicture
);
router.get('/pictures', getPictures);
router.delete('/pictures/:id', deletePicture);

// ── Notifications ─────────────────────────────────
router.get('/notifications', getNotifications);
router.put('/notifications/:id/read', markNotificationRead);
router.put('/notifications/read-all', markAllNotificationsRead);

// ── Profile ───────────────────────────────────────
router.put('/profile', updateProfile);


router.put('/customers/:id/trust', trustCustomerForSA);
router.put('/customers/:id/flag', flagCustomerForSA);

export default router;