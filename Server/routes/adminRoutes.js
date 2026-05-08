import express from 'express';
import { protect } from '../middleware/auth.js';
import {
  getDashboard,
  updatePriceDifference,
  uploadPicture,
  getPictures,
  deletePicture,
  getPendingCustomers,
  approveCustomer,
  getAllCustomers,
  getOrders,
  approveOrder,
  getAnalytics,
  getNotifications,
  markNotificationRead,
} from '../controllers/adminController.js';

const router = express.Router();

// All routes require authentication (Admin or Super Admin)
router.use(protect);

// Dashboard & Prices
router.get('/dashboard', getDashboard);
router.put('/price-difference', updatePriceDifference);

// Picture Management
router.post('/pictures', uploadPicture);
router.get('/pictures', getPictures);
router.delete('/pictures/:id', deletePicture);

// Customer Management
router.get('/pending-customers', getPendingCustomers);
router.put('/approve-customer/:id', approveCustomer);
router.get('/customers', getAllCustomers);

// Order Management
router.get('/orders', getOrders);
router.put('/approve-order/:id', approveOrder);

// Analytics
router.get('/analytics', getAnalytics);

// Notifications
router.get('/notifications', getNotifications);
router.put('/notifications/:id/read', markNotificationRead);

export default router;