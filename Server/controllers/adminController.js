// ============================================================
// controllers/adminController.js
// ============================================================
import Admin from '../models/Admin.js';
import mongoose from 'mongoose';
import Customer from '../models/Customer.js';
import Order from '../models/Order.js';
import Picture from '../models/Picture.js';
import Notification from '../models/Notification.js';
import Currency from '../models/Currency.js';
import { cloudinaryDeleteImage } from '../middleware/upload.js';
import {
  fetchAllPrices,
  fetchGoldPriceUSD,
  fetchDollarRatePKR,
  calculatePricePerTola,
  applyPriceDifference,
  convertQuantity,
  calculateTotalPrice,
} from '../utils/goldPriceCalculator.js';
import {
  generateWhatsAppLink,
  whatsAppTemplates,
  formatWhatsAppNumber,
} from '../utils/whatsapp.js';
import { generateReceipt } from '../utils/receiptGenerator.js';

// ── Supported currencies ──────────────────────────────────
const SUPPORTED_CURRENCIES = ['USD', 'SAR', 'AED', 'EUR', 'GBP'];

// ── DASHBOARD ─────────────────────────────────────────────
export const getDashboard = async (req, res) => {
  try {
    const adminId = req.user.id;
    const [livePrices, admin, currencies] = await Promise.all([
      fetchAllPrices(),
      Admin.findById(adminId),
      Currency.find(),
    ]);

    const currencyMap = {};
    currencies.forEach(c => { currencyMap[c.currency] = c; });

    const basePKR_24k    = livePrices.gold.pricePerTolaPKR;
    const base2385       = Math.round((basePKR_24k * (23.85 / 24)) * 100) / 100;
    const basePKR_silver = livePrices.silver.pricePerTolaPKR;

    // Get orders with approved or completed status to find active customers
    const [pendingOrders, totalOrders, approvedOrders, completedOrders] = await Promise.all([
      Order.countDocuments({ adminId, status: 'pending' }),
      Order.countDocuments({ adminId }),
      Order.countDocuments({ adminId, status: 'approved' }),
      Order.countDocuments({ adminId, status: 'completed' }),
    ]);

    // Get unique customer IDs from approved AND completed orders
    const orderCustomers = await Order.aggregate([
      { 
        $match: { 
          adminId: new mongoose.Types.ObjectId(adminId),
          status: { $in: ['approved', 'completed'] }
        } 
      },
      { $group: { _id: '$customerId' } },
      { $group: { _id: null, customers: { $addToSet: '$_id' } } }
    ]);
    
    const activeCustomerIds = orderCustomers[0]?.customers || [];
    const totalCustomers = activeCustomerIds.length;

    // Get trusted customers from the Customer collection (based on isTrusted flag)
    const trustedCustomers = await Customer.countDocuments({
      _id: { $in: activeCustomerIds },
      isTrusted: true
    });

    // Get flagged customers from the Customer collection (based on isFlagged flag)
    const flaggedCustomers = await Customer.countDocuments({
      _id: { $in: activeCustomerIds },
      isFlagged: true
    });

    const pendingCustomers = 0; // No pending customers needed anymore

    // ── Build currency entries ────────────────────────────
    // Admin's rates are: pure live rate + admin's OWN diff only.
    // The SA diff belongs to the SA's shop only — it does NOT apply to admin shops.
    const currencyEntries = Object.fromEntries(
      Object.entries(livePrices.currencies).map(([code, data]) => {
        // Pure live rate from exchange API (no SA adjustments)
        const liveRate = data.rate;

        // Admin's own sell/buy diffs — default to 0 safely
        const adminDiff    = Number(admin.currencyDiff?.[code]    ?? 0) || 0;
        const adminBuyDiff = Number(admin.currencyBuyDiff?.[code] ?? 0) || 0;

        // Admin's final rates = live + admin's own diff only
        const adjustedRate = liveRate + adminDiff;
        const buyRate      = liveRate + adminBuyDiff;

        return [code, {
          ...data,
          liveRate,        // raw live rate
          adjustedRate,    // admin sell rate (live + adminDiff)
          buyRate,         // admin buy rate (live + adminBuyDiff)
          adminDiff,       // admin's own sell diff (for display)
          adminBuyDiff,    // admin's own buy diff (for display)
        }];
      })
    );

    res.status(200).json({
      success: true,
      livePrices: {
        gold: {
          priceUSD:               livePrices.gold.priceUSD,
          basePricePerTola_24k:   basePKR_24k,
          basePricePerTola_2385k: base2385,

          // Sell prices (customer buys from shop)
          myPrice_24k:   applyPriceDifference(basePKR_24k, admin.diff_24k   ?? 0),
          myPrice_2385k: applyPriceDifference(base2385,    admin.diff_2385k ?? 0),
          diff_24k:      admin.diff_24k   ?? 0,
          diff_2385k:    admin.diff_2385k ?? 0,

          // Buy prices (customer sells to shop)
          myBuyPrice_24k:   applyPriceDifference(basePKR_24k, admin.buy_diff_24k   ?? 0),
          myBuyPrice_2385k: applyPriceDifference(base2385,    admin.buy_diff_2385k ?? 0),
          buy_diff_24k:     admin.buy_diff_24k   ?? 0,
          buy_diff_2385k:   admin.buy_diff_2385k ?? 0,
        },
        silver: {
          priceUSD:         livePrices.silver.priceUSD,
          basePricePerTola: basePKR_silver,

          // Sell
          myPrice:     applyPriceDifference(basePKR_silver, admin.diff_silver    ?? 0),
          diff_silver: admin.diff_silver ?? 0,

          // Buy
          myBuyPrice:      applyPriceDifference(basePKR_silver, admin.buy_diff_silver ?? 0),
          buy_diff_silver: admin.buy_diff_silver ?? 0,
        },
        currencies: currencyEntries,
        lastUpdated: livePrices.timestamp,
      },
      shopInfo: {
        shopName:       admin.shopName,
        shopLogo:       admin.shopLogo,
        phoneNumber:    admin.phoneNumber,
        whatsappNumber: admin.whatsappNumber,
        address:        admin.address,
        city:           admin.city,
      },
      stats: { 
        pendingOrders, 
        pendingCustomers,
        totalCustomers, 
        totalOrders, 
        trustedCustomers, 
        flaggedCustomers,
        approvedOrders,
        completedOrders
      },
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ── PRICE DIFFERENCE ──────────────────────────────────────
export const updatePriceDifference = async (req, res) => {
  try {
    const {
      diff_24k, diff_2385k, diff_silver,
      buy_diff_24k, buy_diff_2385k, buy_diff_silver,
      currencyDiff,
      currencyBuyDiff,
    } = req.body;

    const admin = await Admin.findById(req.user.id);

    // Sell diffs
    if (diff_24k       !== undefined) admin.diff_24k       = Number(diff_24k);
    if (diff_2385k     !== undefined) admin.diff_2385k     = Number(diff_2385k);
    if (diff_silver    !== undefined) admin.diff_silver    = Number(diff_silver);

    // Buy diffs
    if (buy_diff_24k    !== undefined) admin.buy_diff_24k    = Number(buy_diff_24k);
    if (buy_diff_2385k  !== undefined) admin.buy_diff_2385k  = Number(buy_diff_2385k);
    if (buy_diff_silver !== undefined) admin.buy_diff_silver = Number(buy_diff_silver);

    // Currency sell diffs (all 5)
    if (currencyDiff && typeof currencyDiff === 'object') {
      for (const code of SUPPORTED_CURRENCIES) {
        if (currencyDiff[code] !== undefined) {
          admin.currencyDiff[code] = Number(currencyDiff[code]);
        }
      }
    }

    // Currency buy diffs (all 5)
    if (currencyBuyDiff && typeof currencyBuyDiff === 'object') {
      for (const code of SUPPORTED_CURRENCIES) {
        if (currencyBuyDiff[code] !== undefined) {
          admin.currencyBuyDiff[code] = Number(currencyBuyDiff[code]);
        }
      }
    }

    await admin.save();

    res.status(200).json({
      success: true,
      message: 'Price differences updated',
      data: {
        diff_24k:        admin.diff_24k,
        diff_2385k:      admin.diff_2385k,
        diff_silver:     admin.diff_silver,
        buy_diff_24k:    admin.buy_diff_24k,
        buy_diff_2385k:  admin.buy_diff_2385k,
        buy_diff_silver: admin.buy_diff_silver,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ── SHOP SETTINGS ─────────────────────────────────────────
export const updateShopSettings = async (req, res) => {
  try {
    const { shopName, phoneNumber, whatsappNumber, address, city } = req.body;
    const admin = await Admin.findById(req.user.id);

    if (shopName)       admin.shopName       = shopName;
    if (phoneNumber)    admin.phoneNumber    = phoneNumber;
    if (whatsappNumber) admin.whatsappNumber = whatsappNumber;
    if (address)        admin.address        = address;
    if (city)           admin.city           = city;

    if (req.file) {
      if (admin.shopLogoPublicId) await cloudinaryDeleteImage(admin.shopLogoPublicId);
      admin.shopLogo         = req.file.path;
      admin.shopLogoPublicId = req.file.filename;
    }

    await admin.save();
    res.status(200).json({
      success: true,
      message: 'Shop settings updated',
      shop: {
        shopName:    admin.shopName,
        shopLogo:    admin.shopLogo,
        phoneNumber: admin.phoneNumber,
        address:     admin.address,
        city:        admin.city,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ── CUSTOMER MANAGEMENT ───────────────────────────────────
export const getPendingCustomers = async (req, res) => {
  try {
    const customers = await Customer.find({ primaryAdminId: req.user.id, status: 'pending' }).select('-password');
    res.status(200).json({ success: true, count: customers.length, customers });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ── CUSTOMER MANAGEMENT ───────────────────────────────────
// Note: Customer registration is now automatic. No approval needed.
// Admins can only trust or flag customers, and delete them.

export const getAllCustomers = async (req, res) => {
  try {
    const adminId = req.user.id;
    const { isTrusted, isFlagged } = req.query;
    const query = { primaryAdminId: adminId };
    
    // Get all customers for this admin first
    let customers = await Customer.find(query).select('-password').sort({ createdAt: -1 });
    
    // For each customer, check their per-shop trust/flag status for this admin
    let filteredCustomers = customers.map(c => {
      const shopRelation = c.shopRelations?.find(r => r.adminId.toString() === adminId) || {};
      const customerObj = c.toObject();
      
      // Override trust/flag with per-shop values
      customerObj.isTrusted = shopRelation.isTrusted || false;
      customerObj.isFlagged = shopRelation.isFlagged || false;
      customerObj.flagReason = shopRelation.flagReason || null;
      
      return customerObj;
    });
    
    // Apply filters
    if (isTrusted === 'true') {
      filteredCustomers = filteredCustomers.filter(c => c.isTrusted === true);
    }
    if (isFlagged === 'true') {
      filteredCustomers = filteredCustomers.filter(c => c.isFlagged === true);
    }
    
    res.status(200).json({ success: true, count: filteredCustomers.length, customers: filteredCustomers });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const trustCustomer = async (req, res) => {
  try {
    const adminId = req.user.id;
    const customer = await Customer.findById(req.params.id);
    if (!customer) return res.status(404).json({ message: 'Customer not found' });

    // Find or create shop relation for this admin
    const relationIndex = customer.shopRelations.findIndex(r => r.adminId.toString() === adminId);
    
    if (relationIndex === -1) {
      customer.shopRelations.push({
        adminId: adminId,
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

    res.status(200).json({ success: true, message: 'Customer marked as trusted. Future orders will skip approval.' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const flagCustomer = async (req, res) => {
  try {
    const { reason } = req.body;
    const adminId = req.user.id;
    const customer = await Customer.findById(req.params.id);
    if (!customer) return res.status(404).json({ message: 'Customer not found' });

    // Find or create shop relation for this admin
    const relationIndex = customer.shopRelations.findIndex(r => r.adminId.toString() === adminId);
    
    if (relationIndex === -1) {
      customer.shopRelations.push({
        adminId: adminId,
        isTrusted: false,
        isFlagged: true,
        flaggedBy: adminId,
        flagReason: reason || 'Flagged as potential scam'
      });
    } else {
      customer.shopRelations[relationIndex].isTrusted = false;
      customer.shopRelations[relationIndex].isFlagged = true;
      customer.shopRelations[relationIndex].flaggedBy = adminId;
      customer.shopRelations[relationIndex].flagReason = reason || 'Flagged as potential scam';
    }
    
    await customer.save();

    const SAs = await (await import('../models/SuperAdmin.js')).default.find();
    const admin = await Admin.findById(req.user.id);
    for (const sa of SAs) {
      await Notification.create({
        userId: sa._id,
        userModel: 'SuperAdmin',
        title: 'Customer Flagged as Scam',
        message: `${admin.shopName} flagged customer ${customer.name} as scam. Reason: ${reason || 'Not specified'}`,
        type: 'customer_flagged',
        data: { customerId: customer._id, adminId: req.user.id },
      });
    }

    res.status(200).json({ success: true, message: 'Customer flagged as scam and deactivated' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const deleteCustomer = async (req, res) => {
  try {
    const customerId = req.params.id;
    const adminId    = req.user.id;

    const customer = await Customer.findOne({ _id: customerId, primaryAdminId: adminId });
    if (!customer) return res.status(404).json({ message: 'Customer not found or you do not have permission to delete them' });

    const orderCount = await Order.countDocuments({ customerId });
    if (orderCount > 0) {
      return res.status(400).json({ message: `Cannot delete customer because they have ${orderCount} order(s). Delete the orders first.` });
    }

    await Customer.deleteOne({ _id: customerId });
    res.status(200).json({ success: true, message: 'Customer deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ── ORDER MANAGEMENT ──────────────────────────────────────
export const getOrders = async (req, res) => {
  try {
    const { status, orderType, page = 1, limit = 20 } = req.query;
    const query = { adminId: req.user.id };
    if (status)    query.status    = status;
    if (orderType) query.orderType = orderType;

    const skip = (Number(page) - 1) * Number(limit);
    const [orders, total] = await Promise.all([
      Order.find(query)
        .populate('customerId', 'name email phoneNumber whatsappNumber shopRelations')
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

export const approveOrder = async (req, res) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, adminId: req.user.id });
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.status !== 'pending') return res.status(400).json({ message: 'Order is not in pending state' });

    order.status     = 'approved';
    order.approvedBy = req.user.id;
    order.approvedAt = new Date();
    await order.save();

    const [customer, admin] = await Promise.all([
      Customer.findById(order.customerId),
      Admin.findById(req.user.id),
    ]);

    // Auto-trust logic REMOVED - customers must be trusted manually by admin

    await Notification.create({
      userId:    order.customerId,
      userModel: 'Customer',
      title:     'Order Approved!',
      message:   `Your ${order.orderType} order for ${order.quantity} ${order.unit} of ${order.metalType} has been approved.`,
      type:      'order',
      data:      { orderId: order._id },
    });

    const waMessage = whatsAppTemplates.orderApproved(customer.name, {
      orderType: order.orderType, metalType: order.metalType, carat: order.carat,
      quantity: order.quantity, unit: order.unit,
      finalPricePerTolaPKR: order.finalPricePerTolaPKR, totalAmount: order.totalAmount,
    });

    res.status(200).json({
      success: true,
      message: 'Order approved',
      whatsappLink: generateWhatsAppLink(customer.whatsappNumber || customer.phoneNumber, waMessage),
      order,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const rejectOrder = async (req, res) => {
  try {
    const { reason } = req.body;
    const order = await Order.findOne({ _id: req.params.id, adminId: req.user.id });
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.status !== 'pending') return res.status(400).json({ message: 'Order is not in pending state' });

    order.status          = 'rejected';
    order.rejectionReason = reason || 'Rejected by shop';
    await order.save();

    const customer = await Customer.findById(order.customerId);
    await Notification.create({
      userId:    order.customerId,
      userModel: 'Customer',
      title:     'Order Rejected',
      message:   `Your order has been rejected. Reason: ${reason || 'Please contact the shop for details.'}`,
      type:      'order',
      data:      { orderId: order._id },
    });

    res.status(200).json({
      success: true,
      message: 'Order rejected',
      whatsappLink: generateWhatsAppLink(
        customer.whatsappNumber || customer.phoneNumber,
        whatsAppTemplates.orderRejected(customer.name, reason)
      ),
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const completeOrder = async (req, res) => {
  try {
    const { paymentReceived, finalizedAmount } = req.body;
    const order = await Order.findOne({ _id: req.params.id, adminId: req.user.id });
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.status !== 'approved') return res.status(400).json({ message: 'Order must be approved before completing' });

    order.status          = 'completed';
    order.paymentStatus   = paymentReceived ? 'paid' : 'pending';
    order.paymentTime     = new Date();
    order.finalizedAmount = finalizedAmount || order.totalAmount;
    order.priceLocked     = true;
    order.lockedAt        = new Date();
    await order.save();

    const admin = await Admin.findById(req.user.id);
    if (order.orderType === 'sell') {
      admin.totalSales  += order.finalizedAmount;
      admin.salesCount  += 1;
    } else {
      admin.totalPurchases += order.finalizedAmount;
      admin.purchasesCount += 1;
    }
    await admin.save();

    await Customer.findByIdAndUpdate(order.customerId, {
      $inc: { totalOrders: 1, totalSpent: order.finalizedAmount },
    });

    const customer = await Customer.findById(order.customerId);
    const receipt   = generateReceipt(order, admin, customer);

    await Notification.create({
      userId:    order.customerId,
      userModel: 'Customer',
      title:     'Transaction Completed!',
      message:   `Your transaction (Receipt: ${order.receiptNumber}) has been completed. Total: PKR ${order.finalizedAmount.toLocaleString()}`,
      type:      'order',
      data:      { orderId: order._id, receiptNumber: order.receiptNumber },
    });

    res.status(200).json({
      success: true,
      message: 'Order completed',
      receipt,
      whatsappLink: generateWhatsAppLink(
        customer.whatsappNumber || customer.phoneNumber,
        whatsAppTemplates.orderCompleted(customer.name, order.receiptNumber, order.finalizedAmount)
      ),
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const getOrderReceipt = async (req, res) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, adminId: req.user.id });
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.status !== 'completed') return res.status(400).json({ message: 'Receipt only available for completed orders' });

    const [admin, customer] = await Promise.all([
      Admin.findById(req.user.id),
      Customer.findById(order.customerId),
    ]);

    const receipt = generateReceipt(order, admin, customer);
    res.status(200).json({ success: true, receipt });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const deleteOrder = async (req, res) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, adminId: req.user.id });
    if (!order) return res.status(404).json({ message: 'Order not found or you do not have permission to delete it' });
    if (order.status === 'completed') return res.status(400).json({ message: 'Cannot delete completed orders' });

    await Order.deleteOne({ _id: req.params.id });
    res.status(200).json({ success: true, message: 'Order deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ── PICTURE MANAGEMENT ────────────────────────────────────
export const uploadPicture = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'Please upload an image file' });
    const { title, description, type, weight, price, showOnHomePage, showToAdmins } = req.body;

    const picture = await Picture.create({
      uploadedBy:         req.user.id,
      uploaderModel:      'Admin',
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
    const pictures = await Picture.find({ uploadedBy: req.user.id, uploaderModel: 'Admin', isActive: true })
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: pictures.length, pictures });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const getSharedPictures = async (req, res) => {
  try {
    const pictures = await Picture.find({ showToAdmins: true, isActive: true })
      .populate('uploadedBy', 'shopName name')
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

export const updatePicture = async (req, res) => {
  try {
    const { title, description, type, weight, price, showOnHomePage, showToAdmins } = req.body;
    const picture = await Picture.findOne({ _id: req.params.id, uploadedBy: req.user.id, uploaderModel: 'Admin' });
    if (!picture) return res.status(404).json({ message: 'Picture not found or you do not have permission to edit it' });

    if (title          !== undefined) picture.title          = title || null;
    if (description    !== undefined) picture.description    = description || null;
    if (type           !== undefined) picture.type           = type;
    if (weight         !== undefined) picture.weight         = weight ? Number(weight) : null;
    if (price          !== undefined) picture.price          = price ? Number(price)  : null;
    if (showOnHomePage !== undefined) picture.showOnHomePage = showOnHomePage;
    if (showToAdmins   !== undefined) picture.showToAdmins   = showToAdmins;

    await picture.save();
    res.status(200).json({ success: true, message: 'Picture updated successfully', picture });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ── ADMIN ANALYTICS ───────────────────────────────────────
export const getAnalytics = async (req, res) => {
  try {
    const adminId = req.user.id;
    const admin = await Admin.findById(adminId);

    // Get unique customers with approved/completed orders
    const orderCustomers = await Order.aggregate([
      { 
        $match: { 
          adminId: new mongoose.Types.ObjectId(adminId),
          status: { $in: ['approved', 'completed'] }
        } 
      },
      { $group: { _id: '$customerId' } }
    ]);
    
    const activeCustomerIds = orderCustomers.map(c => c._id);
    const totalCustomers = activeCustomerIds.length;

    const [trustedCustomers, flaggedCustomers] = await Promise.all([
      Customer.countDocuments({ _id: { $in: activeCustomerIds }, isTrusted: true }),
      Customer.countDocuments({ _id: { $in: activeCustomerIds }, isFlagged: true }),
    ]);

    const [
      totalOrders, pendingOrders, approvedOrders, completedOrders, rejectedOrders,
    ] = await Promise.all([
      Order.countDocuments({ adminId }),
      Order.countDocuments({ adminId, status: 'pending' }),
      Order.countDocuments({ adminId, status: 'approved' }),
      Order.countDocuments({ adminId, status: 'completed' }),
      Order.countDocuments({ adminId, status: 'rejected' }),
    ]);

    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const [recentOrders, monthlyTrend] = await Promise.all([
      Order.find({ adminId })
        .populate('customerId', 'name phoneNumber')
        .sort({ createdAt: -1 })
        .limit(10),
      Order.aggregate([
        { $match: { adminId: new mongoose.Types.ObjectId(adminId), createdAt: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id:     { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
            count:   { $sum: 1 },
            revenue: { $sum: { $ifNull: ['$finalizedAmount', '$totalAmount'] } },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),
    ]);

    // ── NEW: Weekly Sales & Buys Data (Last 7 days) ─────────────────────────
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const weeklyOrders = await Order.aggregate([
      {
        $match: {
          adminId: new mongoose.Types.ObjectId(adminId),
          createdAt: { $gte: sevenDaysAgo },
          status: 'completed'
        }
      },
      {
        $group: {
          _id: { $dayOfWeek: '$createdAt' },
          sales: {
            $sum: {
              $cond: [{ $eq: ['$orderType', 'buy'] }, { $ifNull: ['$finalizedAmount', '$totalAmount'] }, 0]
            }
          },
          buys: {
            $sum: {
              $cond: [{ $eq: ['$orderType', 'sell'] }, { $ifNull: ['$finalizedAmount', '$totalAmount'] }, 0]
            }
          },
          salesCount: { $sum: { $cond: [{ $eq: ['$orderType', 'buy'] }, 1, 0] } },
          buysCount: { $sum: { $cond: [{ $eq: ['$orderType', 'sell'] }, 1, 0] } },
          orderCount: { $sum: 1 }
        }
      },
      { $sort: { '_id': 1 } }
    ]);

    const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const weeklyData = [];
    for (let i = 1; i <= 7; i++) {
      const found = weeklyOrders.find(w => w._id === i);
      weeklyData.push({
        day: DAY_NAMES[i - 1],
        sales: found?.sales || 0,
        buys: found?.buys || 0,
        salesCount: found?.salesCount || 0,
        buysCount: found?.buysCount || 0,
        totalOrders: found?.orderCount || 0
      });
    }

    // ── NEW: Daily Sales & Buys Data (Last 30 days) ─────────────────────────
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    thirtyDaysAgo.setHours(0, 0, 0, 0);

    const dailyOrders = await Order.aggregate([
      {
        $match: {
          adminId: new mongoose.Types.ObjectId(adminId),
          createdAt: { $gte: thirtyDaysAgo },
          status: 'completed'
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
            day: { $dayOfMonth: '$createdAt' },
            date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }
          },
          sales: {
            $sum: {
              $cond: [{ $eq: ['$orderType', 'buy'] }, { $ifNull: ['$finalizedAmount', '$totalAmount'] }, 0]
            }
          },
          buys: {
            $sum: {
              $cond: [{ $eq: ['$orderType', 'sell'] }, { $ifNull: ['$finalizedAmount', '$totalAmount'] }, 0]
            }
          },
          salesCount: { $sum: { $cond: [{ $eq: ['$orderType', 'buy'] }, 1, 0] } },
          buysCount: { $sum: { $cond: [{ $eq: ['$orderType', 'sell'] }, 1, 0] } },
          orderCount: { $sum: 1 }
        }
      },
      { $sort: { '_id.date': 1 } }
    ]);

    const dailyData = dailyOrders.map(d => ({
      date: d._id.date,
      sales: d.sales,
      buys: d.buys,
      salesCount: d.salesCount,
      buysCount: d.buysCount,
      totalOrders: d.orderCount
    }));

    res.status(200).json({
      success: true,
      shopInfo: { 
        shopName: admin.shopName
      },
      customers: { 
        total: totalCustomers, 
        trusted: trustedCustomers, 
        flagged: flaggedCustomers,
        pending: 0
      },
      orders: { 
        total: totalOrders, 
        pending: pendingOrders, 
        approved: approvedOrders, 
        completed: completedOrders, 
        rejected: rejectedOrders 
      },
      revenue: { 
        totalSales: admin.totalSales || 0, 
        totalPurchases: admin.totalPurchases || 0, 
        salesCount: admin.salesCount || 0, 
        purchasesCount: admin.purchasesCount || 0 
      },
      recentOrders,
      monthlyTrend,
      weeklyData,   // NEW: weekly sales/buys data
      dailyData,    // NEW: daily sales/buys data (last 30 days)
    });
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
// ── ADMIN NOTIFICATIONS ───────────────────────────────────
export const getNotifications = async (req, res) => {
  try {
    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ userId: req.user.id, userModel: 'Admin' }).sort({ createdAt: -1 }).limit(50),
      Notification.countDocuments({ userId: req.user.id, userModel: 'Admin', isRead: false }),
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

export const markAllNotificationsRead = async (req, res) => {
  try {
    await Notification.updateMany({ userId: req.user.id, userModel: 'Admin', isRead: false }, { isRead: true });
    res.status(200).json({ success: true, message: 'All notifications marked as read' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ── WHATSAPP LINK GENERATOR ───────────────────────────────
export const getWhatsAppLink = async (req, res) => {
  try {
    const { customerId, templateType } = req.body;
    const customer = await Customer.findById(customerId);
    if (!customer) return res.status(404).json({ message: 'Customer not found' });

    let message = '';
    if (templateType === 'general') {
      message = `Hello ${customer.name}, this is ${req.user.shopName}. How can we assist you?`;
    } else if (templateType === 'priceUpdate') {
      const admin = await Admin.findById(req.user.id);
      const [goldUSD, dollarPKR] = await Promise.all([fetchGoldPriceUSD(), fetchDollarRatePKR()]);
      const base = calculatePricePerTola(goldUSD, dollarPKR);
      message = `Dear ${customer.name}, today's gold price at ${admin.shopName}:\n24K: PKR ${applyPriceDifference(base, admin.diff_24k).toLocaleString()}/tola\n23.85K: PKR ${applyPriceDifference(Math.round(base * (23.85 / 24) * 100) / 100, admin.diff_2385k).toLocaleString()}/tola`;
    }

    res.status(200).json({
      success: true,
      whatsappLink: generateWhatsAppLink(customer.whatsappNumber || customer.phoneNumber, message),
      phone: formatWhatsAppNumber(customer.whatsappNumber || customer.phoneNumber),
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};