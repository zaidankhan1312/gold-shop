// ============================================================
// controllers/superAdminController.js
// ============================================================
import SuperAdmin from '../models/SuperAdmin.js';
import Admin from '../models/Admin.js';
import Customer from '../models/Customer.js';
import Order from '../models/Order.js';
import Price from '../models/Price.js';
import Currency from '../models/Currency.js';
import Picture from '../models/Picture.js';
import Notification from '../models/Notification.js';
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

// ── DASHBOARD ─────────────────────────────────────────────────────────────────
export const getDashboard = async (req, res) => {
  try {
    const [livePrices, sa, currencies, admins] = await Promise.all([
      fetchAllPrices(),
      SuperAdmin.findById(req.user.id),
      Currency.find(),
      Admin.find().select('-password'),
    ]);

    const currencyMap = {};
    currencies.forEach(c => { currencyMap[c.currency] = c; });

    const basePKR_gold   = livePrices.gold.pricePerTolaPKR;
    const base2385       = livePrices.gold.price2385PerTolaPKR;
    const basePKR_silver = livePrices.silver.pricePerTolaPKR;

    // Latest silver diff from Price collection (global SA silver diff)
    const latestSilver = await Price.findOne({ type: 'silver' }).sort({ createdAt: -1 });
    const silverDiff     = latestSilver?.diff_silver     ?? 0;
    const silverBuyDiff  = latestSilver?.buy_diff_silver ?? 0;

    res.status(200).json({
      success: true,
      livePrices: {
        gold: {
          priceUSD:            livePrices.gold.priceUSD,
          basePricePerTolaPKR: basePKR_gold,
          base2385PerTolaPKR:  base2385,
          myPrice_24k:         applyPriceDifference(basePKR_gold, sa.diff_24k),
          myPrice_2385k:       applyPriceDifference(base2385, sa.diff_2385k),
          myBuyPrice_24k:      applyPriceDifference(basePKR_gold, sa.buy_diff_24k ?? 0),
          myBuyPrice_2385k:    applyPriceDifference(base2385, sa.buy_diff_2385k ?? 0),
          diff_24k:            sa.diff_24k,
          diff_2385k:          sa.diff_2385k,
          buy_diff_24k:        sa.buy_diff_24k   ?? 0,
          buy_diff_2385k:      sa.buy_diff_2385k ?? 0,
        },
        silver: {
          priceUSD:            livePrices.silver.priceUSD,
          basePricePerTolaPKR: basePKR_silver,
          myPrice:             applyPriceDifference(basePKR_silver, silverDiff),
          myBuyPrice:          applyPriceDifference(basePKR_silver, silverBuyDiff),
          diff_silver:         silverDiff,
          buy_diff_silver:     silverBuyDiff,
        },
        currencies: {
          live: livePrices.currencies,
          adjusted: Object.fromEntries(
            Object.entries(livePrices.currencies).map(([code, data]) => {
              const dbCurr     = currencyMap[code];
              const diff       = dbCurr?.difference     ?? 0;
              const buyDiff    = dbCurr?.buy_difference ?? 0;
              return [code, {
                ...data,
                difference:    diff,
                buy_difference: buyDiff,
                adjustedRate:  data.rate + diff,
                buyRate:       data.rate + buyDiff,
              }];
            })
          ),
        },
        lastUpdated: livePrices.timestamp,
      },
      shops: admins.map(a => ({
        id:             a._id,
        shopName:       a.shopName,
        shopLogo:       a.shopLogo,
        diff_24k:       a.diff_24k,
        diff_2385k:     a.diff_2385k,
        diff_silver:    a.diff_silver    ?? 0,
        buy_diff_24k:   a.buy_diff_24k   ?? 0,
        buy_diff_2385k: a.buy_diff_2385k ?? 0,
        isActive:       a.isActive,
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

// ── SILVER PRICE DIFFERENCE (global — stored in Price collection) ─────────────
// Now handles both diff_silver (sell) and buy_diff_silver (buy)
export const updateSilverPriceDifference = async (req, res) => {
  try {
    const { diff_silver, buy_diff_silver } = req.body;

    // At least one must be provided
    if (diff_silver === undefined && buy_diff_silver === undefined) {
      return res.status(400).json({ message: 'diff_silver or buy_diff_silver must be provided' });
    }
    if (diff_silver !== undefined && isNaN(Number(diff_silver))) {
      return res.status(400).json({ message: 'diff_silver must be a number' });
    }
    if (buy_diff_silver !== undefined && isNaN(Number(buy_diff_silver))) {
      return res.status(400).json({ message: 'buy_diff_silver must be a number' });
    }

    const [silverUSD, dollarPKR] = await Promise.all([
      fetchSilverPriceUSD(),
      fetchDollarRatePKR(),
    ]);

    const basePKR = calculatePricePerTola(silverUSD, dollarPKR);

    // Get latest silver record to carry forward unchanged values
    const latestSilver = await Price.findOne({ type: 'silver' }).sort({ createdAt: -1 });

    const sellDiff = diff_silver    !== undefined ? Number(diff_silver)    : (latestSilver?.diff_silver     ?? 0);
    const buyDiff  = buy_diff_silver !== undefined ? Number(buy_diff_silver) : (latestSilver?.buy_diff_silver ?? 0);

    const adjusted    = applyPriceDifference(basePKR, sellDiff);
    const adjustedBuy = applyPriceDifference(basePKR, buyDiff);

    await Price.create({
      type:                 'silver',
      originalPriceUSD:     silverUSD,
      dollarRatePKR:        dollarPKR,
      basePricePerTolaPKR:  basePKR,
      diff_silver:          sellDiff,
      buy_diff_silver:      buyDiff,
      adjustedPrice_silver: adjusted,
      adjustedBuyPrice_silver: adjustedBuy,
      lastUpdatedBy:        req.user.id,
    });

    // Notify all active admins
    const admins = await Admin.find({ isActive: true });
    const notifMsg = diff_silver !== undefined
      ? `Silver 999 sell price updated. New price: PKR ${adjusted.toLocaleString()}/tola`
      : `Silver 999 buy price updated. New price: PKR ${adjustedBuy.toLocaleString()}/tola`;

    await Notification.insertMany(admins.map(a => ({
      userId:    a._id,
      userModel: 'Admin',
      title:     'Silver Price Updated',
      message:   notifMsg,
      type:      'price_update',
      data:      { diff_silver: sellDiff, buy_diff_silver: buyDiff },
    })));

    res.status(200).json({
      success: true,
      message: 'Silver 999 price difference updated',
      data: {
        diff_silver:             sellDiff,
        buy_diff_silver:         buyDiff,
        basePricePerTolaPKR:     basePKR,
        adjustedPrice_silver:    adjusted,
        adjustedBuyPrice_silver: adjustedBuy,
      },
    });
  } catch (error) {
    console.error('updateSilverPriceDifference error:', error.message);
    res.status(503).json({ message: 'Could not fetch live silver price.', error: error.message });
  }
};

// ── GOLD PRICE DIFFERENCE (sell: 24K + 23.85K; buy: buy_24k + buy_2385k) ─────
export const updatePriceDifference = async (req, res) => {
  try {
    const { diff_24k, diff_2385k, buy_diff_24k, buy_diff_2385k } = req.body;
    const sa = await SuperAdmin.findById(req.user.id);

    // Apply only the fields that were sent
    if (diff_24k       !== undefined) sa.diff_24k       = Number(diff_24k);
    if (diff_2385k     !== undefined) sa.diff_2385k     = Number(diff_2385k);
    if (buy_diff_24k   !== undefined) sa.buy_diff_24k   = Number(buy_diff_24k);
    if (buy_diff_2385k !== undefined) sa.buy_diff_2385k = Number(buy_diff_2385k);
    await sa.save();

    const [goldUSD, dollarPKR] = await Promise.all([fetchGoldPriceUSD(), fetchDollarRatePKR()]);
    const basePKR  = calculatePricePerTola(goldUSD, dollarPKR);
    const base2385 = Math.round((basePKR * (23.85 / 24)) * 100) / 100;

    await Price.create({
      type:                  'gold',
      originalPriceUSD:      goldUSD,
      dollarRatePKR:         dollarPKR,
      basePricePerTolaPKR:   basePKR,
      diff_24k:              sa.diff_24k,
      diff_2385k:            sa.diff_2385k,
      buy_diff_24k:          sa.buy_diff_24k   ?? 0,
      buy_diff_2385k:        sa.buy_diff_2385k ?? 0,
      adjustedPrice_24k:     applyPriceDifference(basePKR, sa.diff_24k),
      adjustedPrice_2385k:   applyPriceDifference(base2385, sa.diff_2385k),
      adjustedBuyPrice_24k:  applyPriceDifference(basePKR, sa.buy_diff_24k   ?? 0),
      adjustedBuyPrice_2385k: applyPriceDifference(base2385, sa.buy_diff_2385k ?? 0),
      lastUpdatedBy:         req.user.id,
    });

    const admins = await Admin.find({ isActive: true });

    // Build notification message based on which price type was updated
    let notifTitle   = 'Gold Price Updated by Super Admin';
    let notifMessage = '';
    if (diff_24k !== undefined || diff_2385k !== undefined) {
      const adjustedSell = applyPriceDifference(basePKR, sa.diff_24k);
      notifMessage = `Gold sell price updated. 24K: PKR ${adjustedSell.toLocaleString()}/tola`;
    } else {
      const adjustedBuy = applyPriceDifference(basePKR, sa.buy_diff_24k ?? 0);
      notifTitle   = 'Gold Buy Price Updated by Super Admin';
      notifMessage = `Gold buy price updated. 24K: PKR ${adjustedBuy.toLocaleString()}/tola`;
    }

    await Notification.insertMany(admins.map(a => ({
      userId:    a._id,
      userModel: 'Admin',
      title:     notifTitle,
      message:   notifMessage,
      type:      'price_update',
      data: {
        diff_24k:      sa.diff_24k,
        diff_2385k:    sa.diff_2385k,
        buy_diff_24k:  sa.buy_diff_24k   ?? 0,
        buy_diff_2385k: sa.buy_diff_2385k ?? 0,
      },
    })));

    res.status(200).json({
      success: true,
      message: 'Price difference updated',
      data: {
        diff_24k:              sa.diff_24k,
        diff_2385k:            sa.diff_2385k,
        buy_diff_24k:          sa.buy_diff_24k   ?? 0,
        buy_diff_2385k:        sa.buy_diff_2385k ?? 0,
        adjustedPrice_24k:     applyPriceDifference(basePKR, sa.diff_24k),
        adjustedPrice_2385k:   applyPriceDifference(base2385, sa.diff_2385k),
        adjustedBuyPrice_24k:  applyPriceDifference(basePKR, sa.buy_diff_24k   ?? 0),
        adjustedBuyPrice_2385k: applyPriceDifference(base2385, sa.buy_diff_2385k ?? 0),
      },
    });
  } catch (error) {
    console.error('updatePriceDifference error:', error.message);
    res.status(503).json({ message: 'Could not fetch live gold price.', error: error.message });
  }
};

// ── ALL PRICES ────────────────────────────────────────────────────────────────
export const getAllPrices = async (req, res) => {
  try {
    const [livePrices, latestGold, currencies] = await Promise.all([
      fetchAllPrices(),
      Price.findOne({ type: 'gold' }).sort({ createdAt: -1 }).populate('lastUpdatedBy', 'name email'),
      Currency.find(),
    ]);

    const currencyMap = {};
    currencies.forEach(c => { currencyMap[c.currency] = c; });

    const latestSilver = await Price.findOne({ type: 'silver' }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      live: livePrices,
      adjusted: {
        gold:       latestGold   || null,
        silver:     latestSilver || null,
        currencies: currencyMap,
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
// Now accepts both `difference` (sell) and `buy_difference` (buy)
export const updateCurrency = async (req, res) => {
  try {
    const { currency } = req.params;
    const { difference, buy_difference } = req.body;
    const validCurrencies = ['USD', 'SAR', 'AED', 'EUR', 'GBP'];
    if (!validCurrencies.includes(currency)) {
      return res.status(400).json({ message: `Invalid currency. Use: ${validCurrencies.join(', ')}` });
    }

    let liveRate;
    if (currency === 'USD') liveRate = await fetchDollarRatePKR();
    else if (currency === 'SAR') liveRate = await fetchRiyalRatePKR();
    else if (currency === 'AED') liveRate = await fetchDirhamRatePKR();
    else {
      const { fetchEurRatePKR, fetchGBPRatePKR } = await import('../utils/goldPriceCalculator.js');
      if (currency === 'EUR') liveRate = await fetchEurRatePKR();
      else liveRate = await fetchGBPRatePKR();
    }

    const currencyNames   = { USD: 'US Dollar', SAR: 'Saudi Riyal', AED: 'UAE Dirham', EUR: 'Euro', GBP: 'British Pound' };
    const currencySymbols = { USD: '$', SAR: '﷼', AED: 'د.إ', EUR: '€', GBP: '£' };

    // Find existing record to preserve values not being updated
    const existing = await Currency.findOne({ currency });

    const sellDiff = difference    !== undefined ? Number(difference)    : (existing?.difference     ?? 0);
    const buyDiff  = buy_difference !== undefined ? Number(buy_difference) : (existing?.buy_difference ?? 0);

    const adjustedRate = liveRate + sellDiff;
    const buyRate      = liveRate + buyDiff;

    await Currency.findOneAndUpdate(
      { currency },
      {
        name:           currencyNames[currency],
        symbol:         currencySymbols[currency],
        liveRatePKR:    liveRate,
        difference:     sellDiff,
        buy_difference: buyDiff,
        adjustedRate,
        buyRate,
        lastUpdatedBy:  req.user.id,
      },
      { upsert: true, new: true }
    );

    res.status(200).json({
      success: true,
      message: `${currency} rate updated`,
      data: { liveRate, adjustedRate, difference: sellDiff, buy_difference: buyDiff, buyRate },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ── ADMIN MANAGEMENT ──────────────────────────────────────────────────────────
export const createAdmin = async (req, res) => {
  try {
    const { name, email, password, shopName, phoneNumber, whatsappNumber, address, city } = req.body;

    const exists = await Admin.findOne({ email });
    if (exists) return res.status(400).json({ message: 'Admin already exists with this email' });

    const admin = await Admin.create({
      name, email, password, shopName,
      phoneNumber:    phoneNumber    || null,
      whatsappNumber: whatsappNumber || phoneNumber || null,
      address:        address        || null,
      city:           city           || null,
      createdBy:      req.user.id,
    });

    res.status(201).json({
      success: true,
      message: 'Shop admin created successfully',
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
    if (!admin) return res.status(404).json({ message: 'Admin not found' });
    res.status(200).json({ success: true, admin });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const updateAdmin = async (req, res) => {
  try {
    const { name, shopName, phoneNumber, whatsappNumber, address, city, isActive, diff_24k, diff_2385k, diff_silver } = req.body;
    const admin = await Admin.findById(req.params.id);
    if (!admin) return res.status(404).json({ message: 'Admin not found' });

    if (name           !== undefined) admin.name           = name;
    if (shopName       !== undefined) admin.shopName       = shopName;
    if (phoneNumber    !== undefined) admin.phoneNumber    = phoneNumber;
    if (whatsappNumber !== undefined) admin.whatsappNumber = whatsappNumber;
    if (address        !== undefined) admin.address        = address;
    if (city           !== undefined) admin.city           = city;
    if (isActive       !== undefined) admin.isActive       = isActive;
    if (diff_24k       !== undefined) admin.diff_24k       = Number(diff_24k);
    if (diff_2385k     !== undefined) admin.diff_2385k     = Number(diff_2385k);
    if (diff_silver    !== undefined) admin.diff_silver    = Number(diff_silver);
    await admin.save();

    res.status(200).json({ success: true, message: 'Admin updated', admin: { ...admin.toObject(), password: undefined } });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const deleteAdmin = async (req, res) => {
  try {
    const admin = await Admin.findById(req.params.id);
    if (!admin) return res.status(404).json({ message: 'Admin not found' });
    if (admin.shopLogoPublicId) await cloudinaryDeleteImage(admin.shopLogoPublicId);
    await admin.deleteOne();
    res.status(200).json({ success: true, message: 'Admin deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const toggleAdminStatus = async (req, res) => {
  try {
    const admin = await Admin.findById(req.params.id);
    if (!admin) return res.status(404).json({ message: 'Admin not found' });
    admin.isActive = !admin.isActive;
    await admin.save();
    res.status(200).json({
      success: true,
      message: `Admin ${admin.isActive ? 'activated' : 'deactivated'}`,
      isActive: admin.isActive,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ── SA ANALYTICS ──────────────────────────────────────────────────────────────
export const getAnalytics = async (req, res) => {
  try {
    const [totalAdmins, activeAdmins, totalCustomers, approvedCustomers, totalOrders, completedOrders, pendingOrders] =
      await Promise.all([
        Admin.countDocuments(),
        Admin.countDocuments({ isActive: true }),
        Customer.countDocuments(),
        Customer.countDocuments({ status: 'approved' }),
        Order.countDocuments(),
        Order.countDocuments({ status: 'completed' }),
        Order.countDocuments({ status: 'pending' }),
      ]);

    const admins = await Admin.find().select('shopName totalSales totalPurchases salesCount purchasesCount');
    const completedOrdersData = await Order.find({ status: 'completed' });
    const totalRevenue = completedOrdersData.reduce((s, o) => s + (o.finalizedAmount || o.totalAmount), 0);

    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    const monthlyOrders = await Order.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          count:   { $sum: 1 },
          revenue: { $sum: { $ifNull: ['$finalizedAmount', '$totalAmount'] } },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    const priceHistory = await Price.find({ type: 'gold' })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('lastUpdatedBy', 'name email');

    res.status(200).json({
      success: true,
      users: { totalAdmins, activeAdmins, inactiveAdmins: totalAdmins - activeAdmins, totalCustomers, approvedCustomers },
      orders: { total: totalOrders, completed: completedOrders, pending: pendingOrders },
      revenue: {
        total:        totalRevenue,
        avgPerOrder:  totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0,
      },
      shopPerformance: admins,
      monthlyTrend:    monthlyOrders,
      priceHistory,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ── PICTURE MANAGEMENT ────────────────────────────────────────────────────────
export const uploadPicture = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'Please upload an image file' });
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

    res.status(201).json({ success: true, message: 'Picture uploaded', picture });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const getPictures = async (req, res) => {
  try {
    const pictures = await Picture.find({ uploadedBy: req.user.id, uploaderModel: 'SuperAdmin', isActive: true })
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: pictures.length, pictures });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const deletePicture = async (req, res) => {
  try {
    const picture = await Picture.findOne({ _id: req.params.id, uploadedBy: req.user.id });
    if (!picture) return res.status(404).json({ message: 'Picture not found' });
    await cloudinaryDeleteImage(picture.cloudinaryPublicId);
    picture.isActive = false;
    await picture.save();
    res.status(200).json({ success: true, message: 'Picture deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ── ALL SYSTEM ORDERS ─────────────────────────────────────────────────────────
export const getAllOrders = async (req, res) => {
  try {
    const { status, adminId, page = 1, limit = 20 } = req.query;
    const query = {};
    if (status)  query.status  = status;
    if (adminId) query.adminId = adminId;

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
      success: true,
      total,
      page:  Number(page),
      pages: Math.ceil(total / Number(limit)),
      orders,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ── ALL CUSTOMERS ─────────────────────────────────────────────────────────────
export const getAllCustomers = async (req, res) => {
  try {
    const { status, isFlagged, page = 1, limit = 20 } = req.query;
    const query = {};
    if (status)               query.status    = status;
    if (isFlagged === 'true') query.isFlagged = true;

    const skip = (Number(page) - 1) * Number(limit);
    const [customers, total] = await Promise.all([
      Customer.find(query)
        .select('-password')
        .populate('approvedBy', 'shopName')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Customer.countDocuments(query),
    ]);

    res.status(200).json({ success: true, total, page: Number(page), pages: Math.ceil(total / Number(limit)), customers });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ── SA NOTIFICATIONS ──────────────────────────────────────────────────────────
export const getNotifications = async (req, res) => {
  try {
    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ userId: req.user.id, userModel: 'SuperAdmin' }).sort({ createdAt: -1 }).limit(50),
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
    res.status(200).json({ success: true, message: 'Notification marked as read' });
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
    res.status(200).json({ success: true, message: 'All notifications marked as read' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ── SA PROFILE ────────────────────────────────────────────────────────────────
export const updateProfile = async (req, res) => {
  try {
    const { name, address } = req.body;
    const sa = await SuperAdmin.findById(req.user.id);
    if (!sa) return res.status(404).json({ message: 'Super admin not found' });

    if (name    !== undefined) sa.name    = name.trim();
    if (address !== undefined) sa.address = address.trim();
    await sa.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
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

// ── SA ORDER STATUS MANAGEMENT ────────────────────────────────────────────────
export const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['pending', 'approved', 'rejected', 'completed'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: `Invalid status. Use: ${validStatuses.join(', ')}` });
    }

    const order = await Order.findById(req.params.id).lean();
    if (!order) return res.status(404).json({ message: 'Order not found' });

    const prevStatus = order.status;
    if (prevStatus === status) {
      return res.status(400).json({ message: `Order is already ${status}` });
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
        const admin = await Admin.findById(order.adminId);
        if (admin) {
          const orderType = order.orderType ? order.orderType.toLowerCase() : '';
          if (orderType === 'sell') {
            admin.totalSales  = (admin.totalSales  || 0) + (order.finalizedAmount || order.totalAmount);
            admin.salesCount  = (admin.salesCount  || 0) + 1;
          } else if (orderType === 'buy') {
            admin.totalPurchases  = (admin.totalPurchases  || 0) + (order.finalizedAmount || order.totalAmount);
            admin.purchasesCount  = (admin.purchasesCount  || 0) + 1;
          }
          await admin.save();
        }
      }

      if (order.customerId) {
        await Customer.findByIdAndUpdate(order.customerId, {
          $inc: { totalOrders: 1, totalSpent: order.finalizedAmount || order.totalAmount },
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

    if (!updatedOrder) return res.status(404).json({ message: 'Order not found' });

    if (order.customerId) {
      await Notification.create({
        userId:    order.customerId,
        userModel: 'Customer',
        title:     `Order ${status.charAt(0).toUpperCase() + status.slice(1)}`,
        message:   `Your order status has been updated to ${status} by the system.`,
        type:      'order',
        data:      { orderId: order._id },
      });
    }

    res.status(200).json({ success: true, message: `Order status updated to ${status}`, order: updatedOrder });
  } catch (error) {
    console.error('updateOrderStatus error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ── SA CUSTOMER STATUS MANAGEMENT ─────────────────────────────────────────────
export const updateCustomerStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['pending', 'approved', 'rejected'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: `Invalid status. Use: ${validStatuses.join(', ')}` });
    }

    const customer = await Customer.findById(req.params.id);
    if (!customer) return res.status(404).json({ message: 'Customer not found' });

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

    res.status(200).json({ success: true, message: `Customer status updated to ${status}`, customer });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};