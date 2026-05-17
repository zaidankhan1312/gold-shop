// ============================================================
// routes/publicRoutes.js  — No authentication needed
// ============================================================
import express from 'express';
import { getHomePage, getLivePrices, getShopDetail } from '../controllers/publicController.js';

const router = express.Router();

router.get('/', getHomePage);
router.get('/prices', getLivePrices);
router.get('/shop/:id', getShopDetail);   // ← was missing

export default router;