// controllers/superAdminController.js
import SuperAdmin    from '../models/SuperAdmin.js';
import Admin         from '../models/Admin.js';
import Customer      from '../models/Customer.js';
import Order         from '../models/Order.js';
import Price         from '../models/Price.js';
import Currency      from '../models/Currency.js';
import Picture       from '../models/Picture.js';
import Notification  from '../models/Notification.js';
import mongoose      from 'mongoose';
import { cloudinaryDeleteImage } from '../middleware/upload.js';
import {
  calculatePricePerTola,
  applyPriceDifference,
  fetchAllPrices,
  fetchGoldPriceUSD,
  fetchSilverPriceUSD,
  fetchDollarRatePKR,
  fetchRiyalRatePKR,
  fetchDirhamRatePKR,
} from '../utils/goldPriceCalculator.js';

// ─── Shared helpers ────────────────────────────────────────────────────────────

const round2 = (n) => Math.round(n * 100) / 100;

async function latestSilverDiffs() {
  const doc = await Price.findOne({ type: 'silver' }).sort({ createdAt: -1 }).lean();
  return {
    sellDiff: doc?.diff_silver      ?? 0,
    buyDiff:  doc?.buy_diff_silver  ?? 0,
  };
}

// ── DASHBOARD ──────────────────────────────────────────────────────────────────
export const getDashboard = async (req, res) => {
  try {
   const [livePrices, sa, admins] = await Promise.all([
      fetchAllPrices(),
      SuperAdmin.findById(req.user.id),
      Admin.find().select('-password'),
    ]);

    const basePKR_gold   = livePrices.gold.pricePerTolaPKR;
    const base2385       = livePrices.gold.price2385PerTolaPKR
      ?? round2(basePKR_gold * (23.85 / 24));
    const basePKR_silver = livePrices.silver.pricePerTolaPKR;

    const { sellDiff: silverSellDiff, buyDiff: silverBuyDiff } = await latestSilverDiffs();

    const goldSellDiff_24k    = sa.diff_24k       ?? 0;
    const goldSellDiff_2385k  = sa.diff_2385k     ?? 0;
    const goldBuyDiff_24k     = sa.buy_diff_24k   ?? 0;
    const goldBuyDiff_2385k   = sa.buy_diff_2385k ?? 0;

    res.status(200).json({
      success: true,
      livePrices: {
        gold: {
          priceUSD:              livePrices.gold.priceUSD,
          basePricePerTolaPKR:   basePKR_gold,
          base2385PerTolaPKR:    base2385,
          myPrice_24k:           applyPriceDifference(basePKR_gold, goldSellDiff_24k),
          myPrice_2385k:         applyPriceDifference(base2385,     goldSellDiff_2385k),
          diff_24k:              goldSellDiff_24k,
          diff_2385k:            goldSellDiff_2385k,
          myBuyPrice_24k:        applyPriceDifference(basePKR_gold, goldBuyDiff_24k),
          myBuyPrice_2385k:      applyPriceDifference(base2385,     goldBuyDiff_2385k),
          buy_diff_24k:          goldBuyDiff_24k,
          buy_diff_2385k:        goldBuyDiff_2385k,
        },
        silver: {
          priceUSD:            livePrices.silver.priceUSD,
          basePricePerTolaPKR: basePKR_silver,
          myPrice:             applyPriceDifference(basePKR_silver, silverSellDiff),
          diff_silver:         silverSellDiff,
          myBuyPrice:          applyPriceDifference(basePKR_silver, silverBuyDiff),
          buy_diff_silver:     silverBuyDiff,
        },
      currencies: {
          live: livePrices.currencies,
          adjusted: Object.fromEntries(
            Object.entries(livePrices.currencies).map(([code, data]) => {
              // Read diffs from SuperAdmin's own document, not Currency collection
              const sellDiff = sa.currencyDiff?.[code]    ?? 0;
              const buyDiff  = sa.currencyBuyDiff?.[code] ?? 0;
              return [code, {
                ...data,
                difference:     sellDiff,
                buy_difference: buyDiff,
                adjustedRate:   data.rate + sellDiff,
                buyRate:        data.rate + buyDiff,
              }];
            })
          ),
        },
        lastUpdated: livePrices.timestamp,
      },
      shops: admins.map((a) => ({
        id:             a._id,
        shopName:       a.shopName,
        shopLogo:       a.shopLogo,
        isActive:       a.isActive,
        diff_24k:       a.diff_24k       ?? 0,
        diff_2385k:     a.diff_2385k     ?? 0,
        diff_silver:    a.diff_silver    ?? 0,
        buy_diff_24k:   a.buy_diff_24k   ?? 0,
        buy_diff_2385k: a.buy_diff_2385k ?? 0,
        totalSales:     a.totalSales,
        totalPurchases: a.totalPurchases,
      })),
    });
  } catch (error) {
    console.error('getDashboard error:', error.message);
    res.status(503).json({
      message: 'Live price feed unavailable. Check your API keys.',
      error: error.message,
    });
  }
};

// ── GOLD PRICE DIFFERENCE ─────────────────────────────────────────────────────
export const updatePriceDifference = async (req, res) => {
  try {
    const { diff_24k, diff_2385k, buy_diff_24k, buy_diff_2385k } = req.body;

    if (
      diff_24k       === undefined &&
      diff_2385k     === undefined &&
      buy_diff_24k   === undefined &&
      buy_diff_2385k === undefined
    ) {
      return res.status(400).json({ message: 'At least one price difference field must be provided.' });
    }

    const sa = await SuperAdmin.findById(req.user.id);
    if (!sa) return res.status(404).json({ message: 'Super admin not found.' });

    if (diff_24k       !== undefined) sa.diff_24k       = Number(diff_24k);
    if (diff_2385k     !== undefined) sa.diff_2385k     = Number(diff_2385k);
    if (buy_diff_24k   !== undefined) sa.buy_diff_24k   = Number(buy_diff_24k);
    if (buy_diff_2385k !== undefined) sa.buy_diff_2385k = Number(buy_diff_2385k);
    await sa.save();

    const [goldUSD, dollarPKR] = await Promise.all([fetchGoldPriceUSD(), fetchDollarRatePKR()]);
    const basePKR  = calculatePricePerTola(goldUSD, dollarPKR);
    const base2385 = round2(basePKR * (23.85 / 24));

    const adjSell_24k    = applyPriceDifference(basePKR,  sa.diff_24k       ?? 0);
    const adjSell_2385k  = applyPriceDifference(base2385, sa.diff_2385k     ?? 0);
    const adjBuy_24k     = applyPriceDifference(basePKR,  sa.buy_diff_24k   ?? 0);
    const adjBuy_2385k   = applyPriceDifference(base2385, sa.buy_diff_2385k ?? 0);

    await Price.create({
      type:                   'gold',
      originalPriceUSD:       goldUSD,
      dollarRatePKR:          dollarPKR,
      basePricePerTolaPKR:    basePKR,
      diff_24k:               sa.diff_24k       ?? 0,
      diff_2385k:             sa.diff_2385k     ?? 0,
      buy_diff_24k:           sa.buy_diff_24k   ?? 0,
      buy_diff_2385k:         sa.buy_diff_2385k ?? 0,
      adjustedPrice_24k:      adjSell_24k,
      adjustedPrice_2385k:    adjSell_2385k,
      adjustedBuyPrice_24k:   adjBuy_24k,
      adjustedBuyPrice_2385k: adjBuy_2385k,
      lastUpdatedBy:          req.user.id,
    });

    const isBuySide = buy_diff_24k !== undefined || buy_diff_2385k !== undefined;
    const notifTitle = isBuySide ? 'Gold Buy Price Updated' : 'Gold Sell Price Updated';
    const notifMsg   = isBuySide
      ? `Gold buy price updated. 24K buy: PKR ${adjBuy_24k.toLocaleString()}/tola`
      : `Gold sell price updated. 24K sell: PKR ${adjSell_24k.toLocaleString()}/tola`;

    const admins = await Admin.find({ isActive: true });
    if (admins.length) {
      await Notification.insertMany(admins.map((a) => ({
        userId:    a._id,
        userModel: 'Admin',
        title:     notifTitle,
        message:   notifMsg,
        type:      'price_update',
        data: {
          diff_24k:       sa.diff_24k       ?? 0,
          diff_2385k:     sa.diff_2385k     ?? 0,
          buy_diff_24k:   sa.buy_diff_24k   ?? 0,
          buy_diff_2385k: sa.buy_diff_2385k ?? 0,
        },
      })));
    }

    res.status(200).json({
      success: true,
      message: `Gold ${isBuySide ? 'buy' : 'sell'} prices updated.`,
      data: {
        diff_24k:               sa.diff_24k       ?? 0,
        diff_2385k:             sa.diff_2385k     ?? 0,
        buy_diff_24k:           sa.buy_diff_24k   ?? 0,
        buy_diff_2385k:         sa.buy_diff_2385k ?? 0,
        basePricePerTolaPKR:    basePKR,
        adjustedPrice_24k:      adjSell_24k,
        adjustedPrice_2385k:    adjSell_2385k,
        adjustedBuyPrice_24k:   adjBuy_24k,
        adjustedBuyPrice_2385k: adjBuy_2385k,
      },
    });
  } catch (error) {
    console.error('updatePriceDifference error:', error.message);
    res.status(503).json({ message: 'Could not fetch live gold price.', error: error.message });
  }
};

// ── SILVER PRICE DIFFERENCE ───────────────────────────────────────────────────
export const updateSilverPriceDifference = async (req, res) => {
  try {
    const { diff_silver, buy_diff_silver } = req.body;
 
    if (diff_silver === undefined && buy_diff_silver === undefined) {
      return res.status(400).json({ message: 'diff_silver or buy_diff_silver must be provided.' });
    }
 
    // ── 1. Load the SuperAdmin and update the fields on the document ─────────
    const sa = await SuperAdmin.findById(req.user.id);
    if (!sa) return res.status(404).json({ message: 'Super admin not found.' });
 
    if (diff_silver     !== undefined) sa.diff_silver     = Number(diff_silver);
    if (buy_diff_silver !== undefined) sa.buy_diff_silver = Number(buy_diff_silver);
    await sa.save();  // ← this is the missing line that caused the bug
 
    // ── 2. Fetch live silver price ────────────────────────────────────────────
    const [silverUSD, dollarPKR] = await Promise.all([
      fetchSilverPriceUSD(),
      fetchDollarRatePKR(),
    ]);
    const basePKR = calculatePricePerTola(silverUSD, dollarPKR);
 
    const sellDiff = sa.diff_silver;
    const buyDiff  = sa.buy_diff_silver;
 
    const adjSell = applyPriceDifference(basePKR, sellDiff);
    const adjBuy  = applyPriceDifference(basePKR, buyDiff);
 
    // ── 3. Write Price history record ─────────────────────────────────────────
    await Price.create({
      type:                    'silver',
      originalPriceUSD:        silverUSD,
      dollarRatePKR:           dollarPKR,
      basePricePerTolaPKR:     basePKR,
      diff_silver:             sellDiff,
      buy_diff_silver:         buyDiff,
      adjustedPrice_silver:    adjSell,
      adjustedBuyPrice_silver: adjBuy,
      lastUpdatedBy:           req.user.id,
    });
 
    // ── 4. Notify admins ──────────────────────────────────────────────────────
    const isBuySide = buy_diff_silver !== undefined;
    const notifMsg  = isBuySide
      ? `Silver 999 buy price updated. Buy price: PKR ${adjBuy.toLocaleString()}/tola`
      : `Silver 999 sell price updated. Sell price: PKR ${adjSell.toLocaleString()}/tola`;
 
    const admins = await Admin.find({ isActive: true });
    if (admins.length) {
      await Notification.insertMany(admins.map((a) => ({
        userId:    a._id,
        userModel: 'Admin',
        title:     'Silver Price Updated',
        message:   notifMsg,
        type:      'price_update',
        data:      { diff_silver: sellDiff, buy_diff_silver: buyDiff },
      })));
    }
 
    res.status(200).json({
      success: true,
      message: `Silver 999 ${isBuySide ? 'buy' : 'sell'} price updated.`,
      data: {
        diff_silver:             sellDiff,
        buy_diff_silver:         buyDiff,
        basePricePerTolaPKR:     basePKR,
        adjustedPrice_silver:    adjSell,
        adjustedBuyPrice_silver: adjBuy,
      },
    });
  } catch (error) {
    console.error('updateSilverPriceDifference error:', error.message);
    res.status(503).json({ message: 'Could not fetch live silver price.', error: error.message });
  }
};

// ── LIVE PRICE STREAM (SSE) ───────────────────────────────────────────────────
// Browser connects once → server pushes fresh prices every 30s automatically.
// No page refresh needed. Works with your existing fetchAllPrices cache.

export const getLivePriceStream = async (req, res) => {
  res.setHeader('Content-Type',                'text/event-stream');
  res.setHeader('Cache-Control',               'no-cache');
  res.setHeader('Connection',                  'keep-alive');
  res.setHeader('Access-Control-Allow-Origin', process.env.FRONTEND_URL || '*');
  res.flushHeaders();

  // ADD THIS LINE – kicks the browser into connected state
  res.write(':ok\n\n');

  if (res.socket) {
    res.socket.setNoDelay(true);
    res.socket.setTimeout(0);
  }

  const sa = await SuperAdmin.findById(req.user.id).lean();

  const sendPrices = async () => {
    try {
      const [livePrices, latestSilverDoc] = await Promise.all([
        fetchAllPrices(),                                                     // instant — already cached
        Price.findOne({ type: 'silver' }).sort({ createdAt: -1 }).lean(),
      ]);

      const basePKR_gold   = livePrices.gold.pricePerTolaPKR;
      const base2385       = livePrices.gold.price2385PerTolaPKR
        ?? Math.round(basePKR_gold * (23.85 / 24) * 100) / 100;
      const basePKR_silver = livePrices.silver.pricePerTolaPKR;

      const silverSellDiff = latestSilverDoc?.diff_silver     ?? 0;
      const silverBuyDiff  = latestSilverDoc?.buy_diff_silver ?? 0;

      const payload = {
        gold: {
          priceUSD:              livePrices.gold.priceUSD,
          basePricePerTolaPKR:   basePKR_gold,
          base2385PerTolaPKR:    base2385,
          myPrice_24k:           applyPriceDifference(basePKR_gold, sa.diff_24k       ?? 0),
          myPrice_2385k:         applyPriceDifference(base2385,     sa.diff_2385k     ?? 0),
          myBuyPrice_24k:        applyPriceDifference(basePKR_gold, sa.buy_diff_24k   ?? 0),
          myBuyPrice_2385k:      applyPriceDifference(base2385,     sa.buy_diff_2385k ?? 0),
          diff_24k:              sa.diff_24k       ?? 0,
          diff_2385k:            sa.diff_2385k     ?? 0,
          buy_diff_24k:          sa.buy_diff_24k   ?? 0,
          buy_diff_2385k:        sa.buy_diff_2385k ?? 0,
        },
        silver: {
          priceUSD:            livePrices.silver.priceUSD,
          basePricePerTolaPKR: basePKR_silver,
          myPrice:             applyPriceDifference(basePKR_silver, silverSellDiff),
          myBuyPrice:          applyPriceDifference(basePKR_silver, silverBuyDiff),
          diff_silver:         silverSellDiff,
          buy_diff_silver:     silverBuyDiff,
        },
        currencies: {
          live:     livePrices.currencies,
          adjusted: Object.fromEntries(
            Object.entries(livePrices.currencies).map(([code, data]) => {
              const sellDiff = sa.currencyDiff?.[code]    ?? 0;
              const buyDiff  = sa.currencyBuyDiff?.[code] ?? 0;
              return [code, {
                ...data,
                difference:     sellDiff,
                buy_difference: buyDiff,
                adjustedRate:   data.rate + sellDiff,
                buyRate:        data.rate + buyDiff,
              }];
            })
          ),
        },
        timestamp: livePrices.timestamp,
      };

      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    } catch (err) {
      res.write(`data: ${JSON.stringify({ error: 'Price feed temporarily unavailable' })}\n\n`);
    }
  };

  // Send immediately on connect
  await sendPrices();

  // Then push every 30 seconds
  const interval = setInterval(sendPrices, 30_000);

  // Heartbeat every 20s to keep connection alive through proxies/load balancers
  const heartbeat = setInterval(() => {
    res.write(': heartbeat\n\n');
  }, 20_000);

  // Clean up when browser disconnects (tab closed, navigation, logout)
  req.on('close', () => {
    clearInterval(interval);
    clearInterval(heartbeat);
  });
};

// ── ALL PRICES ─────────────────────────────────────────────────────────────────
export const getAllPrices = async (req, res) => {
  try {
    const [livePrices, latestGold, sa] = await Promise.all([
      fetchAllPrices(),
      Price.findOne({ type: 'gold' }).sort({ createdAt: -1 }).populate('lastUpdatedBy', 'name email'),
      SuperAdmin.findById(req.user.id).select('currencyDiff currencyBuyDiff'),
    ]);

    const latestSilver = await Price.findOne({ type: 'silver' }).sort({ createdAt: -1 });

    // Build currency diffs from SA's own document instead of Currency collection
    const currencyDiffs = {};
    ['USD', 'SAR', 'AED', 'EUR', 'GBP'].forEach((code) => {
      currencyDiffs[code] = {
        difference:     sa?.currencyDiff?.[code]    ?? 0,
        buy_difference: sa?.currencyBuyDiff?.[code] ?? 0,
      };
    });

    res.status(200).json({
      success: true,
      live: livePrices,
      adjusted: {
        gold:       latestGold   ?? null,
        silver:     latestSilver ?? null,
        currencies: currencyDiffs,
      },
    });
  } catch (error) {
    console.error('getAllPrices error:', error.message);
    res.status(503).json({
      message: 'Live price feed unavailable. Check your API keys.',
      error: error.message,
    });
  }
};

// ── CURRENCY UPDATE ───────────────────────────────────────────────────────────
export const updateCurrency = async (req, res) => {
  try {
    const { currency } = req.params;
    const { difference, buy_difference } = req.body;

    const validCurrencies = ['USD', 'SAR', 'AED', 'EUR', 'GBP'];
    if (!validCurrencies.includes(currency)) {
      return res.status(400).json({ message: `Invalid currency. Use: ${validCurrencies.join(', ')}` });
    }
    if (difference     !== undefined && isNaN(Number(difference))) {
      return res.status(400).json({ message: 'difference must be a number.' });
    }
    if (buy_difference !== undefined && isNaN(Number(buy_difference))) {
      return res.status(400).json({ message: 'buy_difference must be a number.' });
    }
    if (difference === undefined && buy_difference === undefined) {
      return res.status(400).json({ message: 'Provide difference or buy_difference.' });
    }

    // ── Save diff on the SuperAdmin's own document (not Currency collection) ──
    const sa = await SuperAdmin.findById(req.user.id);
    if (!sa) return res.status(404).json({ message: 'Super admin not found.' });

    if (difference     !== undefined) sa.currencyDiff[currency]    = Number(difference);
    if (buy_difference !== undefined) sa.currencyBuyDiff[currency] = Number(buy_difference);

    sa.markModified('currencyDiff');
    sa.markModified('currencyBuyDiff');
    await sa.save();

    // ── Fetch live rate just to return useful info in the response ────────────
    let liveRate;
    if (currency === 'USD') {
      liveRate = await fetchDollarRatePKR();
    } else if (currency === 'SAR') {
      liveRate = await fetchRiyalRatePKR();
    } else if (currency === 'AED') {
      liveRate = await fetchDirhamRatePKR();
    } else {
      const { fetchEurRatePKR, fetchGBPRatePKR } = await import('../utils/goldPriceCalculator.js');
      liveRate = currency === 'EUR' ? await fetchEurRatePKR() : await fetchGBPRatePKR();
    }

    const sellDiff     = sa.currencyDiff[currency]    ?? 0;
    const buyDiff      = sa.currencyBuyDiff[currency] ?? 0;
    const adjustedRate = round2(liveRate + sellDiff);
    const buyRate      = round2(liveRate + buyDiff);

    res.status(200).json({
      success: true,
      message: `${currency} ${buy_difference !== undefined ? 'buy' : 'sell'} rate updated.`,
      data: { liveRate, difference: sellDiff, buy_difference: buyDiff, adjustedRate, buyRate },
    });
  } catch (error) {
    console.error('updateCurrency error:', error.message);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ── ANALYTICS ──────────────────────────────────────────────────────────────────
export const getAnalytics = async (req, res) => {
  try {
    const [
      totalAdmins, activeAdmins, totalCustomers, approvedCustomers,
      totalOrders, completedOrders, pendingOrders, cancelledOrders, processingOrders,
    ] = await Promise.all([
      Admin.countDocuments(),
      Admin.countDocuments({ isActive: true }),
      Customer.countDocuments(),
      Customer.countDocuments({ status: 'approved' }),
      Order.countDocuments(),
      Order.countDocuments({ status: 'completed' }),
      Order.countDocuments({ status: 'pending' }),
      Order.countDocuments({ status: 'cancelled' }),
      Order.countDocuments({ status: 'processing' }),
    ]);

    const admins = await Admin.find().select(
      'shopName totalSales totalPurchases salesCount purchasesCount'
    );

    const completedOrdersData = await Order.find({ status: 'completed' }).lean();
    const totalRevenue = completedOrdersData.reduce(
      (s, o) => s + (o.finalizedAmount || o.totalAmount || 0), 0
    );

    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const monthlyOrders = await Order.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id:     { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          count:   { $sum: 1 },
          revenue: { $sum: { $ifNull: ['$finalizedAmount', '$totalAmount'] } },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    const priceHistory = await Price.find({ type: 'gold' })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('lastUpdatedBy', 'name email')
      .lean();

    res.status(200).json({
      success: true,
      users: {
        totalAdmins, activeAdmins,
        inactiveAdmins:   totalAdmins - activeAdmins,
        totalCustomers, approvedCustomers,
        pendingCustomers: totalCustomers - approvedCustomers,
      },
      orders: { total: totalOrders, completed: completedOrders, pending: pendingOrders, cancelled: cancelledOrders, processing: processingOrders },
      revenue: { total: totalRevenue, avgPerOrder: totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0 },
      shopPerformance: admins,
      monthlyTrend:    monthlyOrders,
      priceHistory,
    });
  } catch (error) {
    console.error('getAnalytics error:', error.message);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ── ALL ORDERS (system-wide) ───────────────────────────────────────────────────
export const getAllOrders = async (req, res) => {
  try {
    const { status, adminId, orderType, page = 1, limit = 20 } = req.query;
    const query = {};
    if (status)    query.status    = status;
    if (adminId)   query.adminId   = adminId;
    if (orderType) query.orderType = orderType;

    const skip = (Number(page) - 1) * Number(limit);
    const [orders, total] = await Promise.all([
      Order.find(query)
        .populate('customerId', 'name email phoneNumber')
        .populate('adminId',    'shopName phoneNumber')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Order.countDocuments(query),
    ]);

    res.status(200).json({
      success: true, total,
      page:  Number(page),
      pages: Math.ceil(total / Number(limit)),
      orders,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ── MY ORDERS (Super Admin's own shop orders) ─────────────────────────────────
// The Super Admin has their own "shop" identified by their user ID as adminId.
// Orders placed through the SA shop will have adminId === SA._id.
export const getMyOrders = async (req, res) => {
  try {
    const { status, orderType, page = 1, limit = 20 } = req.query;
    const saId = req.user.id;

    const query = { adminId: new mongoose.Types.ObjectId(saId) };
    if (status)    query.status    = status;
    if (orderType) query.orderType = orderType;

    const skip = (Number(page) - 1) * Number(limit);
    const [orders, total] = await Promise.all([
      Order.find(query)
        .populate('customerId', 'name email phoneNumber whatsappNumber shopRelations') // ← FIXED: 'customerId' not 'customer'
        .populate('adminId', 'shopName phoneNumber')  // This is fine
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Order.countDocuments(query),
    ]);

    res.status(200).json({
      success: true, total,
      page:  Number(page),
      pages: Math.ceil(total / Number(limit)),
      orders,  // Now orders will have populated customerId with name/email
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ── DELETE ORDER ──────────────────────────────────────────────────────────────
export const deleteOrder = async (req, res) => {
  try {
    const orderId = req.params.id;
    const userId = req.user.id;

    console.log(`Super Admin ${userId} attempting to delete order: ${orderId}`);

    // Find the order
    const order = await Order.findById(orderId);
    
    if (!order) {
      return res.status(404).json({ 
        success: false,
        message: 'Order not found.' 
      });
    }

    // Optional: Prevent deleting completed orders if you want
    // if (order.status === 'completed') {
    //   return res.status(400).json({ 
    //     success: false,
    //     message: 'Cannot delete completed orders. Only pending, approved, or rejected orders can be deleted.' 
    //   });
    // }

    // Store order info for response message
    const orderInfo = {
      id: order._id,
      receiptNumber: order.receiptNumber,
      customerName: order.customerId,
      amount: order.totalAmount,
    };

    // Delete the order
    await Order.deleteOne({ _id: orderId });

    console.log(`Order ${orderId} deleted successfully by Super Admin ${userId}`);

    res.status(200).json({
      success: true,
      message: 'Order deleted successfully.',
      data: {
        deletedOrderId: orderId,
        receiptNumber: order.receiptNumber || 'N/A',
      },
    });
  } catch (error) {
    console.error('deleteOrder error:', error.message);
    res.status(500).json({ 
      success: false,
      message: 'Server error while deleting order.',
      error: error.message 
    });
  }
};

// ── UPDATE ORDER STATUS ───────────────────────────────────────────────────────
export const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['pending', 'approved', 'rejected', 'completed'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: `Invalid status. Use: ${validStatuses.join(', ')}` });
    }

    const order = await Order.findById(req.params.id).lean();
    if (!order) return res.status(404).json({ message: 'Order not found.' });

    const prevStatus = order.status;
    if (prevStatus === status) {
      return res.status(400).json({ message: `Order is already ${status}.` });
    }

    const updateData = { status };

    if (status === 'approved' && prevStatus !== 'approved') {
      updateData.approvedBy = req.user.id;
      updateData.approvedAt = new Date();
    }

    if (status === 'completed' && prevStatus !== 'completed') {
      updateData.finalizedAmount = order.finalizedAmount || order.totalAmount;
      updateData.paymentStatus   = 'paid';
      updateData.paymentTime     = new Date();
      updateData.priceLocked     = true;
      updateData.lockedAt        = new Date();

      if (order.adminId) {
        // Check if adminId is a SuperAdmin or Admin
        const admin = await Admin.findById(order.adminId);
        if (admin) {
          const orderType = (order.orderType || '').toLowerCase();
          if (orderType === 'sell') {
            admin.totalSales  = (admin.totalSales  || 0) + (order.finalizedAmount || order.totalAmount || 0);
            admin.salesCount  = (admin.salesCount  || 0) + 1;
          } else if (orderType === 'buy') {
            admin.totalPurchases = (admin.totalPurchases || 0) + (order.finalizedAmount || order.totalAmount || 0);
            admin.purchasesCount = (admin.purchasesCount || 0) + 1;
          }
          await admin.save();
        } else {
          // Could be a SuperAdmin shop order
          const sa = await SuperAdmin.findById(order.adminId);
          if (sa) {
            const orderType = (order.orderType || '').toLowerCase();
            if (orderType === 'sell') {
              sa.totalSales  = (sa.totalSales  || 0) + (order.finalizedAmount || order.totalAmount || 0);
              sa.salesCount  = (sa.salesCount  || 0) + 1;
            } else if (orderType === 'buy') {
              sa.totalPurchases = (sa.totalPurchases || 0) + (order.finalizedAmount || order.totalAmount || 0);
              sa.purchasesCount = (sa.purchasesCount || 0) + 1;
            }
            await sa.save();
          }
        }
      }

      if (order.customerId) {
        await Customer.findByIdAndUpdate(order.customerId, {
          $inc: {
            totalOrders: 1,
            totalSpent:  order.finalizedAmount || order.totalAmount || 0,
          },
        });
      }
    }

    if (status === 'rejected') {
      updateData.rejectionReason = req.body.rejectionReason || 'Updated by Super Admin';
    }

    const updatedOrder = await Order.findByIdAndUpdate(req.params.id, updateData, {
      new: true, runValidators: false,
    })
      .populate('customerId', 'name email phoneNumber')
      .populate('adminId',    'shopName phoneNumber');

    if (!updatedOrder) return res.status(404).json({ message: 'Order not found.' });

    if (order.customerId) {
      await Notification.create({
        userId:    order.customerId,
        userModel: 'Customer',
        title:     `Order ${status.charAt(0).toUpperCase() + status.slice(1)}`,
        message:   `Your order status has been updated to ${status}.`,
        type:      'order',
        data:      { orderId: order._id },
      });
    }

    res.status(200).json({
      success: true,
      message: `Order status updated to ${status}.`,
      order: updatedOrder,
    });
  } catch (error) {
    console.error('updateOrderStatus error:', error.message);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ── ALL CUSTOMERS (system-wide, each customer once) ───────────────────────────
// Each customer appears ONCE. Order counts aggregated across all shops.
// ── ALL CUSTOMERS (system-wide, each customer once) ───────────────────────────
// ── ALL CUSTOMERS (system-wide, each customer once) ───────────────────────────
// Each customer appears ONCE. Order counts aggregated across all shops.
// ── ALL CUSTOMERS (system-wide, each customer once) ───────────────────────────
// Each customer appears ONCE. Order counts aggregated across all shops.
// Only includes customers who have at least ONE approved OR completed order.
// ── ALL CUSTOMERS (system-wide, each customer once) ───────────────────────────
// Only includes customers who have at least ONE approved OR completed order.
// ── ALL CUSTOMERS (system-wide, each customer once) ───────────────────────────
// Only includes customers who have at least ONE approved OR completed order.
export const getAllCustomers = async (req, res) => {
  try {
    const { isFlagged, page = 1, limit = 20 } = req.query;
    
    const skip = (Number(page) - 1) * Number(limit);
    
    // Get all customer IDs that have approved or completed orders using distinct
    const customerIdsWithOrders = await Order.distinct('customerId', {
      status: { $in: ['approved', 'completed'] }
    });
    
    console.log('Customer IDs with approved/completed orders:', customerIdsWithOrders.length);
    
    if (customerIdsWithOrders.length === 0) {
      return res.status(200).json({
        success: true,
        total: 0,
        page: Number(page),
        pages: 0,
        customers: [],
      });
    }
    
    // Build query for customers
    const query = { _id: { $in: customerIdsWithOrders } };
    if (isFlagged === 'true') query.isFlagged = true;
    
    const [customers, total] = await Promise.all([
      Customer.find(query)
        .select('-password')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Customer.countDocuments(query),
    ]);
    
    console.log('Customers found in DB:', customers.length);
    
    // For each customer, aggregate orders across ALL shops - ONLY approved OR completed
    const customerIds = customers.map((c) => c._id);
    
    let orderAggs = [];
    if (customerIds.length > 0) {
      orderAggs = await Order.aggregate([
        { 
          $match: { 
            customerId: { $in: customerIds },
            status: { $in: ['approved', 'completed'] }
          } 
        },
        {
          $group: {
            _id:          '$customerId',
            totalOrders:  { $sum: 1 },
            buyOrders:    { $sum: { $cond: [{ $eq: ['$orderType', 'buy']  }, 1, 0] } },
            sellOrders:   { $sum: { $cond: [{ $eq: ['$orderType', 'sell'] }, 1, 0] } },
            totalSpent:   { $sum: { $ifNull: ['$finalizedAmount', '$totalAmount'] } },
            shops: { $addToSet: '$adminId' },
          },
        },
      ]);
    }
    
    const aggMap = {};
    orderAggs.forEach((a) => {
      aggMap[a._id.toString()] = a;
    });
    
    const enriched = customers.map((c) => {
      const agg = aggMap[c._id.toString()] || {};
      const customerObj = c.toObject();
      
      // Remove any fields that might cause issues
      delete customerObj.approvedBy;
      delete customerObj.approvedAt;
      delete customerObj.status;
      delete customerObj.isActive;
      
      return {
        ...customerObj,
        totalOrders:  agg.totalOrders  ?? 0,
        buyOrders:    agg.buyOrders    ?? 0,
        sellOrders:   agg.sellOrders   ?? 0,
        totalSpent:   agg.totalSpent   ?? 0,
        shopCount:    agg.shops?.length ?? 0,
      };
    });
    
    res.status(200).json({
      success: true, 
      total: total,
      page:  Number(page),
      pages: Math.ceil(total / Number(limit)),
      customers: enriched,
    });
  } catch (error) {
    console.error('getAllCustomers error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ── MY CUSTOMERS (Super Admin's own shop customers) ───────────────────────────
// Customers who placed at least one order with the SA shop.
// Each customer appears ONCE; buy/sell counts are for SA shop only.
// ── MY CUSTOMERS (Super Admin's own shop customers) ───────────────────────────
// Customers who placed at least one order with the SA shop.
// Each customer appears ONCE; buy/sell counts are for SA shop only.
// ONLY includes customers with approved OR completed orders.
// ── MY CUSTOMERS (Super Admin's own shop customers) ───────────────────────────
// Customers who placed at least one order with the SA shop.
// Each customer appears ONCE; buy/sell counts are for SA shop only.
// ONLY includes customers with approved OR completed orders.
export const getMyCustomers = async (req, res) => {
  try {
    const { isFlagged, page = 1, limit = 20 } = req.query;
    const saId = new mongoose.Types.ObjectId(req.user.id);

    // First, get all customer IDs that have approved or completed orders with this shop
    const customerIdsWithOrders = await Order.distinct('customerId', {
      adminId: saId,
      status: { $in: ['approved', 'completed'] }
    });
    
    console.log('Customer IDs with approved/completed orders:', customerIdsWithOrders.length);
    
    if (customerIdsWithOrders.length === 0) {
      return res.status(200).json({
        success: true,
        total: 0,
        page: Number(page),
        pages: 0,
        customers: [],
      });
    }
    
    // Build query for customers - only those with approved/completed orders
    const query = { _id: { $in: customerIdsWithOrders } };
    
    const skip = (Number(page) - 1) * Number(limit);
    
    const [customers, total] = await Promise.all([
      Customer.find(query)
        .select('-password')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Customer.countDocuments(query),
    ]);
    
    // For each customer, aggregate orders for SA shop - ONLY approved OR completed
    const customerIds = customers.map((c) => c._id);
    
    let orderAggs = [];
    if (customerIds.length > 0) {
      orderAggs = await Order.aggregate([
        { 
          $match: { 
            adminId: saId,
            customerId: { $in: customerIds },
            status: { $in: ['approved', 'completed'] }
          } 
        },
        {
          $group: {
            _id:          '$customerId',
            totalOrders:  { $sum: 1 },
            buyOrders:    { $sum: { $cond: [{ $eq: ['$orderType', 'buy']  }, 1, 0] } },
            sellOrders:   { $sum: { $cond: [{ $eq: ['$orderType', 'sell'] }, 1, 0] } },
            totalSpent:   { $sum: { $ifNull: ['$finalizedAmount', '$totalAmount'] } },
            lastOrder:    { $max: '$createdAt' },
          },
        },
      ]);
    }
    
    const aggMap = {};
    orderAggs.forEach((a) => {
      aggMap[a._id.toString()] = a;
    });
    
    const enriched = customers.map((c) => {
      const agg = aggMap[c._id.toString()] || {};
      const customerObj = c.toObject();
      
      // Get per-shop trust/flag status for Super Admin's shop
      let isTrusted = false;
      let isFlagged = false;
      let flagReason = null;
      
      if (customerObj.shopRelations && customerObj.shopRelations.length > 0) {
        const shopRelation = customerObj.shopRelations.find(r => r.adminId.toString() === saId.toString());
        if (shopRelation) {
          isTrusted = shopRelation.isTrusted || false;
          isFlagged = shopRelation.isFlagged || false;
          flagReason = shopRelation.flagReason || null;
        }
      }
      
      // Remove any fields that might cause issues
      delete customerObj.approvedBy;
      delete customerObj.approvedAt;
      delete customerObj.status;
      delete customerObj.isActive;
      delete customerObj.isTrusted;
      delete customerObj.isFlagged;
      delete customerObj.flagReason;
      delete customerObj.flaggedBy;
      
      return {
        ...customerObj,
        totalOrders:  agg.totalOrders  ?? 0,
        buyOrders:    agg.buyOrders    ?? 0,
        sellOrders:   agg.sellOrders   ?? 0,
        totalSpent:   agg.totalSpent   ?? 0,
        lastOrder:    agg.lastOrder    ?? null,
        isTrusted:    isTrusted,
        isFlagged:    isFlagged,
        flagReason:   flagReason,
      };
    });
    
    // Apply flagged filter if needed
    let filteredEnriched = enriched;
    if (isFlagged === 'true') {
      filteredEnriched = enriched.filter(c => c.isFlagged === true);
    }
    
    res.status(200).json({
      success: true, 
      total: filteredEnriched.length,
      page:  Number(page),
      pages: Math.ceil(filteredEnriched.length / Number(limit)),
      customers: filteredEnriched,
    });
  } catch (error) {
    console.error('getMyCustomers error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ── UPDATE CUSTOMER STATUS ────────────────────────────────────────────────────
export const updateCustomerStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['pending', 'approved', 'rejected'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: `Invalid status. Use: ${validStatuses.join(', ')}` });
    }

    const customer = await Customer.findById(req.params.id);
    if (!customer) return res.status(404).json({ message: 'Customer not found.' });

    customer.status = status;
    if (status === 'approved') {
      customer.isActive  = true;
      customer.approvedBy = req.user.id;
      customer.approvedAt = new Date();
    }
    if (status === 'rejected' || status === 'pending') {
      customer.isActive = false;
    }
    await customer.save();

    await Notification.create({
      userId:    customer._id,
      userModel: 'Customer',
      title:     'Account Status Updated',
      message:   `Your account status has been updated to ${status}.`,
      type:      'customer_approval',
      data:      { customerId: customer._id },
    });

    res.status(200).json({ success: true, message: `Customer status updated to ${status}.`, customer });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ── SUPER ADMIN TRUST CUSTOMER (FOR SUPER ADMIN'S OWN SHOP) ─────────────────────
export const trustCustomerForSA = async (req, res) => {
  try {
    const saId = req.user.id;
    const customer = await Customer.findById(req.params.id);
    if (!customer) return res.status(404).json({ message: 'Customer not found' });

    // Find or create shop relation for Super Admin's own shop
    const relationIndex = customer.shopRelations.findIndex(r => r.adminId.toString() === saId);
    
    if (relationIndex === -1) {
      customer.shopRelations.push({
        adminId: saId,
        isTrusted: true,
        isFlagged: false,
        flaggedBy: null,
        flagReason: null
      });
    } else {
      customer.shopRelations[relationIndex].isTrusted = true;
      customer.shopRelations[relationIndex].isFlagged = false;
      customer.shopRelations[relationIndex].flaggedBy = null;
      customer.shopRelations[relationIndex].flagReason = null;
    }
    
    await customer.save();

    res.status(200).json({ success: true, message: 'Customer marked as trusted for your shop. Future orders will skip approval.' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ── SUPER ADMIN FLAG CUSTOMER (FOR SUPER ADMIN'S OWN SHOP) ─────────────────────
export const flagCustomerForSA = async (req, res) => {
  try {
    const { reason } = req.body;
    const saId = req.user.id;
    const customer = await Customer.findById(req.params.id);
    if (!customer) return res.status(404).json({ message: 'Customer not found' });

    // Find or create shop relation for Super Admin's own shop
    const relationIndex = customer.shopRelations.findIndex(r => r.adminId.toString() === saId);
    
    if (relationIndex === -1) {
      customer.shopRelations.push({
        adminId: saId,
        isTrusted: false,
        isFlagged: true,
        flaggedBy: saId,
        flagReason: reason || 'Flagged as potential scam'
      });
    } else {
      customer.shopRelations[relationIndex].isTrusted = false;
      customer.shopRelations[relationIndex].isFlagged = true;
      customer.shopRelations[relationIndex].flaggedBy = saId;
      customer.shopRelations[relationIndex].flagReason = reason || 'Flagged as potential scam';
    }
    
    await customer.save();

    res.status(200).json({ success: true, message: 'Customer flagged as scam for your shop' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};





// ── ADMIN MANAGEMENT ───────────────────────────────────────────────────────────
export const createAdmin = async (req, res) => {
  try {
    const { name, email, password, shopName, phoneNumber, whatsappNumber, address, city } = req.body;
   const emailLower = email.toLowerCase().trim();
const [existsInAdmin, existsInSuperAdmin, existsInCustomer] = await Promise.all([
  Admin.findOne({ email: emailLower }),
  SuperAdmin.findOne({ email: emailLower }),
  Customer.findOne({ email: emailLower }),
]);
if (existsInAdmin || existsInSuperAdmin || existsInCustomer) {
  return res.status(400).json({ message: 'An account with this email already exists.' });
}
   const admin = await Admin.create({
  name, email: emailLower, password, shopName,
      phoneNumber:    phoneNumber    || null,
      whatsappNumber: whatsappNumber || phoneNumber || null,
      address:        address        || null,
      city:           city           || null,
      createdBy:      req.user.id,
    });

    res.status(201).json({
      success: true,
      message: 'Shop admin created successfully.',
      admin: {
        id: admin._id, name: admin.name, email: admin.email,
        shopName: admin.shopName, phoneNumber: admin.phoneNumber, isActive: admin.isActive,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const getAllAdmins = async (req, res) => {
  try {
    const admins = await Admin.find().select('-password').sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: admins.length, admins });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const getAdminById = async (req, res) => {
  try {
    const admin = await Admin.findById(req.params.id).select('-password');
    if (!admin) return res.status(404).json({ message: 'Admin not found.' });
    res.status(200).json({ success: true, admin });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const updateAdmin = async (req, res) => {
  try {
    const {
      name, shopName, phoneNumber, whatsappNumber,
      address, city, isActive, diff_24k, diff_2385k, diff_silver,
      buy_diff_24k, buy_diff_2385k, buy_diff_silver,
    } = req.body;
    const admin = await Admin.findById(req.params.id);
    if (!admin) return res.status(404).json({ message: 'Admin not found.' });

    if (name            !== undefined) admin.name            = name;
    if (shopName        !== undefined) admin.shopName        = shopName;
    if (phoneNumber     !== undefined) admin.phoneNumber     = phoneNumber;
    if (whatsappNumber  !== undefined) admin.whatsappNumber  = whatsappNumber;
    if (address         !== undefined) admin.address         = address;
    if (city            !== undefined) admin.city            = city;
    if (isActive        !== undefined) admin.isActive        = isActive;
    if (diff_24k        !== undefined) admin.diff_24k        = Number(diff_24k);
    if (diff_2385k      !== undefined) admin.diff_2385k      = Number(diff_2385k);
    if (diff_silver     !== undefined) admin.diff_silver     = Number(diff_silver);
    if (buy_diff_24k    !== undefined) admin.buy_diff_24k    = Number(buy_diff_24k);
    if (buy_diff_2385k  !== undefined) admin.buy_diff_2385k  = Number(buy_diff_2385k);
    if (buy_diff_silver !== undefined) admin.buy_diff_silver = Number(buy_diff_silver);
    await admin.save();

    const adminObj = admin.toObject();
    delete adminObj.password;
    res.status(200).json({ success: true, message: 'Admin updated.', admin: adminObj });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const deleteAdmin = async (req, res) => {
  try {
    const admin = await Admin.findById(req.params.id);
    if (!admin) return res.status(404).json({ message: 'Admin not found.' });
    if (admin.shopLogoPublicId) await cloudinaryDeleteImage(admin.shopLogoPublicId);
    await admin.deleteOne();
    res.status(200).json({ success: true, message: 'Admin deleted successfully.' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const toggleAdminStatus = async (req, res) => {
  try {
    const admin = await Admin.findById(req.params.id);
    if (!admin) return res.status(404).json({ message: 'Admin not found.' });
    admin.isActive = !admin.isActive;
    await admin.save();
    res.status(200).json({
      success: true,
      message: `Admin ${admin.isActive ? 'activated' : 'deactivated'}.`,
      isActive: admin.isActive,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ── PICTURE MANAGEMENT ─────────────────────────────────────────────────────────
export const uploadPicture = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'Please upload an image file.' });
    const { title, description, type, weight, price, showOnHomePage, showToAdmins } = req.body;

    const picture = await Picture.create({
      uploadedBy:         req.user.id,
      uploaderModel:      'SuperAdmin',
      imageUrl:           req.file.path,
      cloudinaryPublicId: req.file.filename,
      title:              title       || null,
      description:        description || null,
      type:               type        || 'gold',
      weight:             weight      ? Number(weight) : null,
      price:              price       ? Number(price)  : null,
      showOnHomePage:     showOnHomePage !== 'false',
      showToAdmins:       showToAdmins   !== 'false',
    });

    res.status(201).json({ success: true, message: 'Picture uploaded.', picture });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const getPictures = async (req, res) => {
  try {
    const pictures = await Picture.find({
      uploadedBy: req.user.id, uploaderModel: 'SuperAdmin', isActive: true,
    }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: pictures.length, pictures });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const deletePicture = async (req, res) => {
  try {
    const picture = await Picture.findOne({ _id: req.params.id, uploadedBy: req.user.id });
    if (!picture) return res.status(404).json({ message: 'Picture not found.' });
    await cloudinaryDeleteImage(picture.cloudinaryPublicId);
    picture.isActive = false;
    await picture.save();
    res.status(200).json({ success: true, message: 'Picture deleted.' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ── NOTIFICATIONS ──────────────────────────────────────────────────────────────
export const getNotifications = async (req, res) => {
  try {
    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ userId: req.user.id, userModel: 'SuperAdmin' })
        .sort({ createdAt: -1 }).limit(50),
      Notification.countDocuments({ userId: req.user.id, userModel: 'SuperAdmin', isRead: false }),
    ]);
    res.status(200).json({ success: true, unreadCount, notifications });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const markNotificationRead = async (req, res) => {
  try {
    await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { isRead: true }
    );
    res.status(200).json({ success: true, message: 'Notification marked as read.' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const markAllNotificationsRead = async (req, res) => {
  try {
    await Notification.updateMany(
      { userId: req.user.id, userModel: 'SuperAdmin', isRead: false },
      { isRead: true }
    );
    res.status(200).json({ success: true, message: 'All notifications marked as read.' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ── PROFILE ────────────────────────────────────────────────────────────────────
export const updateProfile = async (req, res) => {
  try {
    const { name, address } = req.body;
    const sa = await SuperAdmin.findById(req.user.id);
    if (!sa) return res.status(404).json({ message: 'Super admin not found.' });

    if (name    !== undefined) sa.name    = name.trim();
    if (address !== undefined) sa.address = address.trim();
    await sa.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: {
        id:      sa._id,
        name:    sa.name,
        email:   sa.email,
        address: sa.address ?? null,
        role:    'super_admin',
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};