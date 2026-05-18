// ============================================================
// controllers/customerController.js
// ============================================================
import Customer   from '../models/Customer.js';
import Admin      from '../models/Admin.js';
import SuperAdmin from '../models/SuperAdmin.js';
import Order      from '../models/Order.js';
import Notification from '../models/Notification.js';
import Currency   from '../models/Currency.js';
import Picture    from '../models/Picture.js';
import {
  fetchAllPrices,
  applyPriceDifference,
  convertQuantity,
  calculateTotalPrice,
} from '../utils/goldPriceCalculator.js';
import { generateWhatsAppLink } from '../utils/whatsapp.js';
import { generateReceipt }      from '../utils/receiptGenerator.js';

// ── REGISTRATION ──────────────────────────────────────────
export const register = async (req, res) => {
  try {
    const { name, email, password, phoneNumber, whatsappNumber, address, city } = req.body;

    const existingCustomer = await Customer.findOne({ email });
    if (existingCustomer) return res.status(400).json({ message: 'Email already registered' });

    const customer = await Customer.create({
      name, email, password, phoneNumber,
      whatsappNumber: whatsappNumber || phoneNumber,
      address: address || null,
      city:    city    || null,
      isActive: true,
      status:   'approved',
    });

    try {
      const admins = await Admin.find({ isActive: true });
      const notifs = admins.map((a) => ({
        userId:    a._id,
        userModel: 'Admin',
        title:     'New Customer Registered',
        message:   `${name} (${phoneNumber}) from ${city || 'Unknown city'} has registered.`,
        type:      'customer_registration',
        data:      { customerId: customer._id, customerName: name, email, phone: phoneNumber, city, address },
      }));
      if (notifs.length) await Notification.insertMany(notifs);

      const superAdmins = await SuperAdmin.find({ isActive: true });
      const saNotifs = superAdmins.map((sa) => ({
        userId:    sa._id,
        userModel: 'SuperAdmin',
        title:     'New Customer Registered',
        message:   `${name} registered from ${city || 'Unknown city'}. Email: ${email}, Phone: ${phoneNumber}`,
        type:      'customer_registration',
        data:      { customerId: customer._id },
      }));
      if (saNotifs.length) await Notification.insertMany(saNotifs);
    } catch (notifError) {
      console.error('Failed to send registration notifications:', notifError);
    }

    res.status(201).json({
      success: true,
      message: 'Registration successful! You can now log in.',
      customer: { id: customer._id, name: customer.name, email: customer.email, status: customer.status },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ── GET ALL SHOPS ─────────────────────────────────────────
export const getAllShops = async (req, res) => {
  try {
    const [admins, superAdmins, livePrices, currencies] = await Promise.all([
      Admin.find({ isActive: true }).select('-password -diff_silver -currencyDiff -createdBy'),
      SuperAdmin.find({ isActive: true }).select(
        // ↓ FIX: added diff_silver, buy_diff_24k, buy_diff_2385k, buy_diff_silver
        'shopName phoneNumber whatsappNumber address city profilePicture diff_24k diff_2385k diff_silver buy_diff_24k buy_diff_2385k buy_diff_silver'
      ),
      fetchAllPrices(),
      Currency.find(),
    ]);
 
    const currencyMap = {};
    currencies.forEach((c) => { currencyMap[c.currency] = c; });
 
    const basePKR_24k = livePrices.gold.pricePerTolaPKR;
    const base2385    = Math.round((basePKR_24k * (23.85 / 24)) * 100) / 100;
    const baseSilver  = livePrices.silver.pricePerTolaPKR;
 
    // Regular admin shops
    const adminShops = admins.map((a) => ({
      id:             a._id,
      shopName:       a.shopName,
      shopLogo:       a.shopLogo,
      phoneNumber:    a.phoneNumber,
      whatsappNumber: a.whatsappNumber || a.phoneNumber,
      address:        a.address,
      city:           a.city,
      shopType:       'admin',
      prices: {
        sell_24k:    applyPriceDifference(basePKR_24k, a.diff_24k    ?? 0),
        sell_2385k:  applyPriceDifference(base2385,    a.diff_2385k  ?? 0),
        buy_24k:     applyPriceDifference(basePKR_24k, a.buy_diff_24k    ?? 0),
        buy_2385k:   applyPriceDifference(base2385,    a.buy_diff_2385k  ?? 0),
        sell_silver: applyPriceDifference(baseSilver,  a.diff_silver     ?? 0),
        buy_silver:  applyPriceDifference(baseSilver,  a.buy_diff_silver ?? 0),
      },
      whatsappLink: generateWhatsAppLink(
        a.whatsappNumber || a.phoneNumber || '',
        `Hello, I'm interested in buying/selling gold.`
      ),
    }));
 
    // Super admin shops — FIX: now includes silver sell/buy prices
    const saShops = superAdmins.map((sa) => ({
      id:             sa._id,
      shopName:       sa.shopName || 'GoldChain HQ',
      shopLogo:       sa.profilePicture || null,
      phoneNumber:    sa.phoneNumber,
      whatsappNumber: sa.whatsappNumber || sa.phoneNumber,
      address:        sa.address,
      city:           sa.city,
      shopType:       'super_admin',
      prices: {
        sell_24k:    applyPriceDifference(basePKR_24k, sa.diff_24k        ?? 0),
        sell_2385k:  applyPriceDifference(base2385,    sa.diff_2385k      ?? 0),
        buy_24k:     applyPriceDifference(basePKR_24k, sa.buy_diff_24k    ?? 0),
        buy_2385k:   applyPriceDifference(base2385,    sa.buy_diff_2385k  ?? 0),
        sell_silver: applyPriceDifference(baseSilver,  sa.diff_silver     ?? 0), // ← FIX
        buy_silver:  applyPriceDifference(baseSilver,  sa.buy_diff_silver ?? 0), // ← FIX
      },
      whatsappLink: generateWhatsAppLink(
        sa.whatsappNumber || sa.phoneNumber || '',
        `Hello, I'm interested in buying/selling gold.`
      ),
    }));
 
    const shops = [...saShops, ...adminShops];
 
    res.status(200).json({
      success: true,
      marketPrices: {
        gold_24k_per_tola_PKR:   basePKR_24k,
        gold_2385k_per_tola_PKR: base2385,
        gold_per_oz_USD:         livePrices.gold.priceUSD,
        silver_per_tola_PKR:     livePrices.silver.pricePerTolaPKR,
        currencies: Object.fromEntries(
          Object.entries(livePrices.currencies).map(([code, data]) => {
            const dbC = currencyMap[code];
            return [code, { ...data, adjustedRate: data.rate + (dbC?.difference || 0), difference: dbC?.difference || 0 }];
          })
        ),
        lastUpdated: livePrices.timestamp,
      },
      shops,
      totalShops: shops.length,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ── GET SHOP BY ID ────────────────────────────────────────
export const getShopById = async (req, res) => {
  try {
    const shopId = req.params.id;

    // Try Admin first, then SuperAdmin
    let shopDoc  = null;
    let shopType = 'admin';

    shopDoc = await Admin.findOne({ _id: shopId, isActive: true }).select('-password -diff_silver -currencyDiff -createdBy');
    if (!shopDoc) {
      shopDoc  = await SuperAdmin.findOne({ _id: shopId, isActive: true }).select('shopName phoneNumber address city diff_24k diff_2385k profilePicture');
      shopType = shopDoc ? 'super_admin' : null;
    }

    if (!shopDoc) return res.status(404).json({ message: 'Shop not found' });

    const [livePrices, pictures] = await Promise.all([
      fetchAllPrices(),
      Picture.find({ uploadedBy: shopDoc._id, uploaderModel: shopType === 'admin' ? 'Admin' : 'SuperAdmin', showOnHomePage: true, isActive: true })
        .sort({ createdAt: -1 })
        .limit(12),
    ]);

    const basePKR_24k = livePrices.gold.pricePerTolaPKR;
    const base2385    = Math.round((basePKR_24k * (23.85 / 24)) * 100) / 100;

    res.status(200).json({
      success: true,
      shop: {
        id:          shopDoc._id,
        shopName:    shopDoc.shopName || 'GoldChain HQ',
        shopLogo:    shopDoc.shopLogo || shopDoc.profilePicture || null,
        phoneNumber: shopDoc.phoneNumber,
        address:     shopDoc.address,
        city:        shopDoc.city,
        shopType,
        prices: {
          gold_24k:   { basePrice: basePKR_24k, finalPrice: applyPriceDifference(basePKR_24k, shopDoc.diff_24k   ?? 0), diff: shopDoc.diff_24k   ?? 0 },
          gold_2385k: { basePrice: base2385,    finalPrice: applyPriceDifference(base2385,    shopDoc.diff_2385k ?? 0), diff: shopDoc.diff_2385k ?? 0 },
        },
        pictures,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};


// ── PLACE ORDER ───────────────────────────────────────────
export const placeOrder = async (req, res) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({
        message: 'You must be logged in to place an order.',
      });
    }

    const { adminId, orderType, metalType, carat, quantity, unit, paymentMethod, notes } = req.body;

    let userModel = 'Customer';
    let userName = req.user.name || req.user.shopName || 'User';
    
    if (req.user.role === 'customer') {
      const customer = await Customer.findById(req.user.id);
      if (!customer) return res.status(401).json({ message: 'Customer account not found.' });
      if (!customer.isActive || customer.status !== 'approved') return res.status(403).json({ message: 'Your account must be approved before placing orders.' });
      if (customer.isFlagged) return res.status(403).json({ message: 'Your account has been flagged.' });
      userName = customer.name;
    } else if (req.user.role === 'admin') {
      userModel = 'Admin';
      const admin = await Admin.findById(req.user.id);
      if (admin) userName = admin.shopName || admin.name;
    } else if (req.user.role === 'super_admin') {
      userModel = 'SuperAdmin';
      const sa = await SuperAdmin.findById(req.user.id);
      if (sa) userName = sa.shopName || sa.name;
    }

    if (req.user.id === adminId) {
      return res.status(400).json({ message: 'You cannot buy from or sell to your own shop.' });
    }

    let shopDoc = null;
    let shopType = 'admin';
    shopDoc = await Admin.findOne({ _id: adminId, isActive: true });
    if (!shopDoc) {
      shopDoc = await SuperAdmin.findOne({ _id: adminId, isActive: true });
      shopType = shopDoc ? 'super_admin' : null;
    }
    if (!shopDoc) return res.status(404).json({ message: 'Shop not found or inactive.' });

    const livePrices = await fetchAllPrices();
    const shopName = shopDoc.shopName || 'Shop';
    const isTrusted = req.user.role === 'customer' ? (await Customer.findById(req.user.id))?.isTrusted || false : false;
    const orderStatus = isTrusted ? 'approved' : 'pending';

    // ── CURRENCY ORDER ──────────────────────────────────
    if (metalType === 'currency') {
      const currencyCode = unit;
      const currencyData = livePrices.currencies?.[currencyCode];
      if (!currencyData) return res.status(400).json({ message: `Currency ${currencyCode} not available.` });

      const currencyDoc = await Currency.findOne({ currency: currencyCode });
      const saSellDiff = currencyDoc?.difference ?? 0;
      const saBuyDiff = currencyDoc?.buy_difference ?? 0;
      const shopSellDiff = shopDoc.currencyDiff?.[currencyCode] ?? 0;
      const shopBuyDiff = shopDoc.currencyBuyDiff?.[currencyCode] ?? 0;

      const liveRate = currencyData.rate;
      const finalRate = orderType === 'buy'
        ? liveRate + saSellDiff + shopSellDiff
        : liveRate + saBuyDiff + shopBuyDiff;
      
      const totalAmount = Math.round(Number(quantity) * finalRate * 100) / 100;

      const order = await Order.create({
        customerId: req.user.id,
        adminId,
        orderType,
        metalType: 'currency',
        carat: '24k',
        quantity: Number(quantity),
        unit: currencyCode,
        quantityInTola: 0,
        quantityInGram: 0,
        marketPriceUSD: livePrices.gold.priceUSD,
        dollarRatePKR: liveRate,
        basePricePerTolaPKR: liveRate,
        adminDiffPKR: finalRate - liveRate,
        finalPricePerTolaPKR: finalRate,
        totalAmount,
        paymentMethod: paymentMethod || 'cash',
        notes: notes || null,
        status: orderStatus,
        ...(orderStatus === 'approved' && { approvedBy: adminId, approvedAt: new Date() }),
      });

      const notifTarget = shopType === 'admin' ? 'Admin' : 'SuperAdmin';
      await Notification.create({
        userId: adminId, userModel: notifTarget,
        title: 'New Currency Order',
        message: `${userName} wants to ${orderType} ${quantity} ${currencyCode}. Total: PKR ${totalAmount.toLocaleString()}`,
        type: 'order', data: { orderId: order._id, customerId: req.user.id, totalAmount },
      });
      await Notification.create({
        userId: req.user.id, userModel: userModel,
        title: 'Request Sent!',
        message: `Your ${orderType} request for ${quantity} ${currencyCode} sent to ${shopName}.`,
        type: 'order', data: { orderId: order._id, totalAmount },
      });

      return res.status(201).json({
        success: true,
        message: `Your ${orderType} request has been sent to ${shopName}.`,
        order: { id: order._id, orderType, metalType: 'currency', carat: '24k', quantity, unit: currencyCode, totalAmount, status: order.status, shopName, createdAt: order.createdAt },
      });
    }

    // ── GOLD / SILVER ORDER ────────────────────────────
    const basePKR_24k = livePrices.gold.pricePerTolaPKR;
    const base2385 = Math.round((basePKR_24k * (23.85 / 24)) * 100) / 100;

    let basePricePerTola, adminDiff;
    if (metalType === 'gold') {
      if (carat === '24k') {
        basePricePerTola = basePKR_24k;
        adminDiff = orderType === 'buy' ? (shopDoc.diff_24k ?? 0) : (shopDoc.buy_diff_24k ?? 0);
      } else {
        basePricePerTola = base2385;
        adminDiff = orderType === 'buy' ? (shopDoc.diff_2385k ?? 0) : (shopDoc.buy_diff_2385k ?? 0);
      }
    } else {
      basePricePerTola = livePrices.silver.pricePerTolaPKR;
      adminDiff = orderType === 'buy' ? (shopDoc.diff_silver ?? 0) : (shopDoc.buy_diff_silver ?? 0);
    }

    const finalPricePerTola = applyPriceDifference(basePricePerTola, adminDiff);
    const { tola, gram } = convertQuantity(Number(quantity), unit);
    const totalAmount = calculateTotalPrice(Number(quantity), unit, finalPricePerTola);

    const order = await Order.create({
      customerId: req.user.id, adminId, orderType, metalType, carat,
      quantity: Number(quantity), unit,
      quantityInTola: tola, quantityInGram: gram,
      marketPriceUSD: livePrices.gold.priceUSD,
      dollarRatePKR: livePrices.currencies.USD.rate,
      basePricePerTolaPKR: basePricePerTola,
      adminDiffPKR: adminDiff,
      finalPricePerTolaPKR: finalPricePerTola,
      totalAmount,
      paymentMethod: paymentMethod || 'cash',
      notes: notes || null,
      status: orderStatus,
      ...(orderStatus === 'approved' && { approvedBy: adminId, approvedAt: new Date() }),
    });

    const notifTarget = shopType === 'admin' ? 'Admin' : 'SuperAdmin';
    await Notification.create({
      userId: adminId, userModel: notifTarget,
      title: 'New Order Request',
      message: `${userName} wants to ${orderType} ${quantity} ${unit} of ${metalType} (${carat}). Total: PKR ${totalAmount.toLocaleString()}`,
      type: 'order', data: { orderId: order._id, customerId: req.user.id, totalAmount },
    });
    await Notification.create({
      userId: req.user.id, userModel: userModel,
      title: 'Request Sent!',
      message: `Your ${orderType} request for ${quantity} ${unit} of ${metalType} sent to ${shopName}.`,
      type: 'order', data: { orderId: order._id, totalAmount },
    });

    res.status(201).json({
      success: true,
      message: `Your ${orderType} request has been sent to ${shopName}.`,
      order: { id: order._id, orderType, metalType, carat, quantity, unit, quantityInTola: tola, quantityInGram: gram, pricePerTola: finalPricePerTola, totalAmount, status: order.status, shopName, createdAt: order.createdAt },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ── MY ORDERS ─────────────────────────────────────────────
export const getMyOrders = async (req, res) => {
  try {
    const { status, orderType, page = 1, limit = 20 } = req.query;
    const query = { customerId: req.user.id };
    if (status)    query.status    = status;
    if (orderType) query.orderType = orderType;

    const skip = (Number(page) - 1) * Number(limit);
    const [orders, total] = await Promise.all([
      Order.find(query)
        .populate('adminId', 'shopName shopLogo phoneNumber address')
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

export const getOrderById = async (req, res) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, customerId: req.user.id })
      .populate('adminId', 'shopName shopLogo phoneNumber address');
    if (!order) return res.status(404).json({ message: 'Order not found' });

    let receipt = null;
    if (order.status === 'completed') {
      // Shop may be Admin or SuperAdmin
      let shopDoc = await Admin.findById(order.adminId);
      if (!shopDoc) shopDoc = await SuperAdmin.findById(order.adminId);
      const customer = await Customer.findById(req.user.id);
      if (shopDoc && customer) receipt = generateReceipt(order, shopDoc, customer);
    }

    res.status(200).json({ success: true, order, receipt });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ── PROFILE ───────────────────────────────────────────────
export const updateProfile = async (req, res) => {
  try {
    const { name, phoneNumber, whatsappNumber, address, city } = req.body;
    const customer = await Customer.findById(req.user.id);
    if (!customer) return res.status(404).json({ message: 'Customer not found' });

    if (name           !== undefined) customer.name           = name.trim();
    if (phoneNumber    !== undefined) customer.phoneNumber    = phoneNumber.trim();
    if (whatsappNumber !== undefined) customer.whatsappNumber = whatsappNumber.trim();
    if (address        !== undefined) customer.address        = address.trim();
    if (city           !== undefined) customer.city           = city.trim();

    await customer.save();
    res.status(200).json({
      success: true,
      message: 'Profile updated',
      customer: {
        name:           customer.name,
        email:          customer.email,
        phoneNumber:    customer.phoneNumber,
        whatsappNumber: customer.whatsappNumber,
        address:        customer.address,
        city:           customer.city,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const getProfile = async (req, res) => {
  try {
    const customer = await Customer.findById(req.user.id).select('-password');
    if (!customer) return res.status(404).json({ message: 'Customer not found' });
    res.status(200).json({ success: true, customer });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ── NOTIFICATIONS ─────────────────────────────────────────
export const getNotifications = async (req, res) => {
  try {
    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ userId: req.user.id, userModel: 'Customer' }).sort({ createdAt: -1 }).limit(50),
      Notification.countDocuments({ userId: req.user.id, userModel: 'Customer', isRead: false }),
    ]);
    res.status(200).json({ success: true, unreadCount, notifications });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const markNotificationRead = async (req, res) => {
  try {
    await Notification.findOneAndUpdate({ _id: req.params.id, userId: req.user.id }, { isRead: true });
    res.status(200).json({ success: true, message: 'Notification marked as read' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ── WHATSAPP CONTACT ──────────────────────────────────────
export const getWhatsAppContact = async (req, res) => {
  try {
    let shopDoc = await Admin.findOne({ _id: req.params.id, isActive: true });
    if (!shopDoc) shopDoc = await SuperAdmin.findOne({ _id: req.params.id, isActive: true });
    if (!shopDoc) return res.status(404).json({ message: 'Shop not found' });

    const customer = await Customer.findById(req.user.id);
    const message  = `Hello, I am ${customer.name}. I would like to inquire about gold.`;
    const phone    = shopDoc.whatsappNumber || shopDoc.phoneNumber;

    res.status(200).json({
      success:      true,
      shopWhatsApp: phone,
      whatsappLink: generateWhatsAppLink(phone, message),
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};