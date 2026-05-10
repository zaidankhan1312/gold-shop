// ============================================================
// controllers/customerController.js
// ============================================================
import Customer from '../models/Customer.js';
import Admin from '../models/Admin.js';
import SuperAdmin from '../models/SuperAdmin.js';
import Order from '../models/Order.js';
import Notification from '../models/Notification.js';
import Currency from '../models/Currency.js';
import Picture from '../models/Picture.js';
import {
  fetchAllPrices,
  applyPriceDifference,
  convertQuantity,
  calculateTotalPrice,
} from '../utils/goldPriceCalculator.js';
import { generateWhatsAppLink } from '../utils/whatsapp.js';
import { generateReceipt } from '../utils/receiptGenerator.js';

// ── REGISTRATION ──────────────────────────────────────────
export const register = async (req, res) => {
  try {
    const { name, email, password, phoneNumber, whatsappNumber, address, city } = req.body;

    const existingCustomer = await Customer.findOne({ email });
    if (existingCustomer) return res.status(400).json({ message: 'Email already registered' });

    const customer = await Customer.create({
      name, email, password,
      phoneNumber,
      whatsappNumber: whatsappNumber || phoneNumber,
      address: address || null,
      city: city || null,
      isActive: false,
      status: 'pending',
    });

    // Notify all active admins
    const admins = await Admin.find({ isActive: true });
    const notifs = admins.map(a => ({
      userId: a._id,
      userModel: 'Admin',
      title: 'New Customer Registration',
      message: `${name} (${phoneNumber}) has registered and awaits approval.`,
      type: 'customer_approval',
      data: { customerId: customer._id, customerName: name, phone: phoneNumber },
    }));
    if (notifs.length) await Notification.insertMany(notifs);

    // Notify super admins
    const superAdmins = await SuperAdmin.find({ isActive: true });
    const saNotifs = superAdmins.map(sa => ({
      userId: sa._id,
      userModel: 'SuperAdmin',
      title: 'New Customer Registration',
      message: `${name} registered from ${city || 'Unknown city'}.`,
      type: 'customer_approval',
      data: { customerId: customer._id },
    }));
    if (saNotifs.length) await Notification.insertMany(saNotifs);

    res.status(201).json({
      success: true,
      message: 'Registration successful! Please wait for admin approval.',
      customer: { id: customer._id, name: customer.name, email: customer.email, status: customer.status },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ── GET ALL SHOPS (home page data for customers) ──────────
export const getAllShops = async (req, res) => {
  try {
    const [admins, livePrices, currencies] = await Promise.all([
      Admin.find({ isActive: true }).select('-password -diff_silver -currencyDiff -createdBy'),
      fetchAllPrices(),
      Currency.find(),
    ]);

    const currencyMap = {};
    currencies.forEach(c => { currencyMap[c.currency] = c; });

    const basePKR_24k = livePrices.gold.pricePerTolaPKR;
    const base2385 = Math.round((basePKR_24k * (23.85 / 24)) * 100) / 100;

    const shops = admins.map(a => ({
      id: a._id,
      shopName: a.shopName,
      shopLogo: a.shopLogo,
      phoneNumber: a.phoneNumber,
      whatsappNumber: a.whatsappNumber || a.phoneNumber,
      address: a.address,
      city: a.city,
      prices: {
        gold_24k: { basePrice: basePKR_24k, finalPrice: applyPriceDifference(basePKR_24k, a.diff_24k), diff: a.diff_24k },
        gold_2385k: { basePrice: base2385, finalPrice: applyPriceDifference(base2385, a.diff_2385k), diff: a.diff_2385k },
      },
      whatsappLink: generateWhatsAppLink(a.whatsappNumber || a.phoneNumber || '', `Hello, I'm interested in buying/selling gold.`),
    }));

    res.status(200).json({
      success: true,
      marketPrices: {
        gold_24k_per_tola_PKR: basePKR_24k,
        gold_2385k_per_tola_PKR: base2385,
        gold_per_oz_USD: livePrices.gold.priceUSD,
        silver_per_tola_PKR: livePrices.silver.pricePerTolaPKR,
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
    const admin = await Admin.findOne({ _id: req.params.id, isActive: true }).select('-password -diff_silver -currencyDiff -createdBy');
    if (!admin) return res.status(404).json({ message: 'Shop not found' });

    const [livePrices, pictures] = await Promise.all([
      fetchAllPrices(),
      Picture.find({ uploadedBy: admin._id, uploaderModel: 'Admin', showOnHomePage: true, isActive: true }).sort({ createdAt: -1 }).limit(12),
    ]);

    const basePKR_24k = livePrices.gold.pricePerTolaPKR;
    const base2385 = Math.round((basePKR_24k * (23.85 / 24)) * 100) / 100;

    res.status(200).json({
      success: true,
      shop: {
        id: admin._id,
        shopName: admin.shopName,
        shopLogo: admin.shopLogo,
        phoneNumber: admin.phoneNumber,
        address: admin.address,
        city: admin.city,
        prices: {
          gold_24k: { basePrice: basePKR_24k, finalPrice: applyPriceDifference(basePKR_24k, admin.diff_24k), diff: admin.diff_24k },
          gold_2385k: { basePrice: base2385, finalPrice: applyPriceDifference(base2385, admin.diff_2385k), diff: admin.diff_2385k },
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
    const { adminId, orderType, metalType, carat, quantity, unit, paymentMethod, notes } = req.body;

    const customer = await Customer.findById(req.user.id);
    if (!customer.isActive || customer.status !== 'approved') {
      return res.status(403).json({ message: 'Your account must be approved before placing orders.' });
    }
    if (customer.isFlagged) {
      return res.status(403).json({ message: 'Your account has been flagged. Please contact the shop.' });
    }

    const admin = await Admin.findOne({ _id: adminId, isActive: true });
    if (!admin) return res.status(404).json({ message: 'Shop not found or inactive' });

    // Get live market prices
    const livePrices = await fetchAllPrices();
    const basePKR_24k = livePrices.gold.pricePerTolaPKR;
    const base2385 = Math.round((basePKR_24k * (23.85 / 24)) * 100) / 100;

    // Determine price per tola based on carat
    let basePricePerTola, adminDiff;
    if (metalType === 'gold') {
      if (carat === '24k') { basePricePerTola = basePKR_24k; adminDiff = admin.diff_24k; }
      else { basePricePerTola = base2385; adminDiff = admin.diff_2385k; }
    } else {
      basePricePerTola = livePrices.silver.pricePerTolaPKR;
      adminDiff = admin.diff_silver;
    }

    const finalPricePerTola = applyPriceDifference(basePricePerTola, adminDiff);
    const { tola, gram } = convertQuantity(Number(quantity), unit);
    const totalAmount = calculateTotalPrice(Number(quantity), unit, finalPricePerTola);

    // Trusted customers skip approval
    const orderStatus = customer.isTrusted ? 'approved' : 'pending';

    const order = await Order.create({
      customerId: req.user.id,
      adminId,
      orderType, metalType, carat,
      quantity: Number(quantity), unit,
      quantityInTola: tola,
      quantityInGram: gram,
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

    // Notify admin (unless auto-approved)
    if (orderStatus === 'pending') {
      await Notification.create({
        userId: adminId,
        userModel: 'Admin',
        title: 'New Order Received',
        message: `${customer.name} wants to ${orderType} ${quantity} ${unit} of ${metalType} (${carat}). Total: PKR ${totalAmount.toLocaleString()}`,
        type: 'order',
        data: { orderId: order._id, customerId: req.user.id, totalAmount },
      });
    }

    // Always notify customer
    await Notification.create({
      userId: req.user.id,
      userModel: 'Customer',
      title: orderStatus === 'approved' ? 'Order Auto-Approved!' : 'Order Placed!',
      message: orderStatus === 'approved'
        ? `As a trusted customer, your order has been auto-approved. Total: PKR ${totalAmount.toLocaleString()}`
        : `Your order has been placed and is awaiting shop approval.`,
      type: 'order',
      data: { orderId: order._id, totalAmount },
    });

    // Update primaryAdminId if first time
    if (!customer.primaryAdminId) {
      customer.primaryAdminId = adminId;
      await customer.save();
    }

    res.status(201).json({
      success: true,
      message: orderStatus === 'approved' ? 'Order placed and auto-approved (trusted customer)' : 'Order placed successfully, awaiting shop approval.',
      order: {
        id: order._id,
        orderType, metalType, carat,
        quantity, unit,
        quantityInTola: tola,
        quantityInGram: gram,
        pricePerTola: finalPricePerTola,
        totalAmount,
        status: order.status,
        createdAt: order.createdAt,
      },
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
    if (status) query.status = status;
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

    res.status(200).json({ success: true, total, page: Number(page), pages: Math.ceil(total / Number(limit)), orders });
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
      const [admin, customer] = await Promise.all([
        Admin.findById(order.adminId),
        Customer.findById(req.user.id),
      ]);
      receipt = generateReceipt(order, admin, customer);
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

    if (name) customer.name = name;
    if (phoneNumber) customer.phoneNumber = phoneNumber;
    if (whatsappNumber) customer.whatsappNumber = whatsappNumber;
    if (address) customer.address = address;
    if (city) customer.city = city;
    await customer.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated',
      customer: { name: customer.name, email: customer.email, phoneNumber: customer.phoneNumber, whatsappNumber: customer.whatsappNumber, address: customer.address, city: customer.city },
    });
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
    const admin = await Admin.findOne({ _id: req.params.id, isActive: true });
    if (!admin) return res.status(404).json({ message: 'Shop not found' });

    const customer = await Customer.findById(req.user.id);
    const message = `Hello, I am ${customer.name}. I would like to inquire about gold.`;

    res.status(200).json({
      success: true,
      shopWhatsApp: admin.whatsappNumber || admin.phoneNumber,
      whatsappLink: generateWhatsAppLink(admin.whatsappNumber || admin.phoneNumber, message),
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
