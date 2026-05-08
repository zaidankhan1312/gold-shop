import express from 'express';
import { protect, superAdminOnly } from '../middleware/auth.js';
import {
  createAdmin,
  getAllAdmins,
  getAdminById,
  updateAdmin,
  deleteAdmin,
  getMarketPrice,
  updateMarketPrice,
  getAnalytics,
  getAllPrices, updateGoldPrice, updateSilverPrice, updateCurrency
} from '../controllers/superAdminController.js';

const router = express.Router();

// All routes require authentication and super admin role
router.use(protect);
router.use(superAdminOnly);

// Admin management routes
router.post('/admins', createAdmin);
router.get('/admins', getAllAdmins);
router.get('/admins/:id', getAdminById);
router.put('/admins/:id', updateAdmin);
router.delete('/admins/:id', deleteAdmin);

// Market price routes (LIVE from APIs)
router.get('/market-price', getMarketPrice);
router.put('/market-price', updateMarketPrice);

// Analytics route
router.get('/analytics', getAnalytics);

// Add these routes:
router.get('/all-prices', getAllPrices);
router.put('/gold-price', updateGoldPrice);
router.put('/silver-price', updateSilverPrice);
router.put('/currency/:currency', updateCurrency);

export default router;