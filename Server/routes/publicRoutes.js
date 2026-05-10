// ============================================================
// routes/publicRoutes.js  — No authentication needed
// ============================================================
import express from 'express';
import { getHomePage, getLivePrices } from '../controllers/publicController.js';

const router = express.Router();

router.get('/', getHomePage);
router.get('/prices', getLivePrices);

export default router;
