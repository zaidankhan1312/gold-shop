// ============================================================
// controllers/adminController.js
// ============================================================
import Admin        from '../models/Admin.js';
import Customer     from '../models/Customer.js';
import Order        from '../models/Order.js';
import Picture      from '../models/Picture.js';
import Notification from '../models/Notification.js';
import Currency     from '../models/Currency.js';
import mongoose     from 'mongoose';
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
    currencies.forEach((c) => { currencyMap[c.currency] = c; });

    const basePKR_24k  = livePrices.gold.pricePerTolaPKR;
    const base2385     = Math.round((basePKR_24k * (23.85 / 24)) * 100) / 100;
    const basePKR_silver = livePrices.silver.pricePerTolaPKR;

    const [pendingOrders, pendingCustomers, totalCustomers, totalOrders] = await Promise.all([
      Order.countDocuments({ adminId, status: 'pending' }),
      Customer.countDocuments({ primaryAdminId: adminId, status: 'pending' }),
      Customer.countDocuments({ primaryAdminId: adminId, status: 'approved' }),
      Order.countDocuments({ adminId }),
    ]);

    res.status(200).json({
      success: true,
      livePrices: {
        gold: {
          priceUSD:               livePrices.gold.priceUSD,
          basePricePerTola_24k:   basePKR_24k,
          priceUSD:               livePrices.gold.priceUSD,
          basePricePerTola_24k:   basePKR_24k,
          basePricePerTola_2385k: base2385,

          // Sell prices (customer buys from shop)
          myPrice_24k:    applyPriceDifference(basePKR_24k, admin.diff_24k),
          myPrice_2385k:  applyPriceDifference(base2385,    admin.diff_2385k),
          diff_24k:       admin.diff_24k   ?? 0,
          diff_2385k:     admin.diff_2385k ?? 0,

          // Buy prices (customer sells to shop)
          myBuyPrice_24k:   applyPriceDifference(basePKR_24k, admin.buy_diff_24k   ?? 0),
          myBuyPrice_2385k: applyPriceDifference(base2385,    admin.buy_diff_2385k ?? 0),
          buy_diff_24k:     admin.buy_diff_24k   ?? 0,
          buy_diff_2385k:   admin.buy_diff_2385k ?? 0,
        },
        silver: {
          priceUSD:       livePrices.silver.priceUSD,
          basePricePerTola: basePKR_silver,

          // Sell
          myPrice:    applyPriceDifference(basePKR_silver, admin.diff_silver    ?? 0),
          diff_silver: admin.diff_silver ?? 0,

          // Buy
          myBuyPrice:       applyPriceDifference(basePKR_silver, admin.buy_diff_silver ?? 0),
          buy_diff_silver:  admin.buy_diff_silver ?? 0,
        },
        // Build currency map: liveRate + SA diff + admin sell diff + admin buy diff
        currencies: Object.fromEntries(
          Object.entries(livePrices.currencies).map(([code, data]) => {
            const dbC        = currencyMap[code];
            const adminDiff  = admin.currencyDiff?.[code]    ?? 0;
            const saDiff     = dbC?.difference                ?? 0;
            const sellDiff   = adminDiff + saDiff;

            const adminBuyDiff = admin.currencyBuyDiff?.[code] ?? 0;
            const saBuyDiff    = dbC?.buy_difference            ?? 0;
            const buyDiff      = adminBuyDiff + saBuyDiff;

            return [code, {
              ...data,
              liveRate:      data.rate,
              adjustedRate:  data.rate + sellDiff,
              buyRate:       data.rate + buyDiff,
              adminDiff,
              saDiff,
              adminBuyDiff,
              saBuyDiff,
            }];
          })
        ),
        lastUpdated: livePrices.timestamp,
      },
      shopInfo: {
        shopName:       admin.shopName,
        shopLogo:       admin.shopLogo,
        phoneNumber:    admin.phoneNumber,
        shopName:       admin.shopName,
        shopLogo:       admin.shopLogo,
        phoneNumber:    admin.phoneNumber,
        whatsappNumber: admin.whatsappNumber,
        address:        admin.address,
        city:           admin.city,
      },
      stats: { pendingOrders, pendingCustomers, totalCustomers, totalOrders },
    });
    
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ── PRICE DIFFERENCE ──────────────────────────────────────
// Handles sell diffs, buy diffs, and sell + buy currency diffs for ALL 5 currencies
export const updatePriceDifference = async (req, res) => {
  try {
    const {
      // Sell diffs
      diff_24k, diff_2385k, diff_silver,
      // Buy diffs
      buy_diff_24k, buy_diff_2385k, buy_diff_silver,
      // Currency sell diffs
      currencyDiff,
      // Currency buy diffs
      currencyBuyDiff,
    } = req.body;

    const admin = await Admin.findById(req.user.id);

    // ── Gold/Silver sell diffs ────────────────────────────
    if (diff_24k       !== undefined) admin.diff_24k       = Number(diff_24k);
    if (diff_2385k     !== undefined) admin.diff_2385k     = Number(diff_2385k);
    if (diff_silver    !== undefined) admin.diff_silver    = Number(diff_silver);

    // ── Gold/Silver buy diffs ─────────────────────────────
    if (buy_diff_24k    !== undefined) admin.buy_diff_24k    = Number(buy_diff_24k);
    if (buy_diff_2385k  !== undefined) admin.buy_diff_2385k  = Number(buy_diff_2385k);
    if (buy_diff_silver !== undefined) admin.buy_diff_silver = Number(buy_diff_silver);

    // ── Currency sell diffs (all 5 currencies) ────────────
    if (currencyDiff && typeof currencyDiff === 'object') {
      for (const code of SUPPORTED_CURRENCIES) {
        if (currencyDiff[code] !== undefined) {
          admin.currencyDiff[code] = Number(currencyDiff[code]);
        }
      }
    }

    // ── Currency buy diffs (all 5 currencies) ─────────────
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
        diff_24k:       admin.diff_24k,
        diff_2385k:     admin.diff_2385k,
        diff_silver:    admin.diff_silver,
        buy_diff_24k:   admin.buy_diff_24k,
        buy_diff_2385k: admin.buy_diff_2385k,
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
    if (shopName)       admin.shopName       = shopName;
    if (phoneNumber)    admin.phoneNumber    = phoneNumber;
    if (whatsappNumber) admin.whatsappNumber = whatsappNumber;
    if (address)        admin.address        = address;
    if (city)           admin.city           = city;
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

// All customers associated with this admin's shop (primaryAdminId)
export const getAllCustomers = async (req, res) => {
  try {
    const { status, isTrusted, isFlagged } = req.query;
    const query = { primaryAdminId: req.user.id };
    if (status)              query.status    = status;
    if (status)              query.status    = status;
    if (isTrusted === 'true') query.isTrusted = true;
    if (isFlagged === 'true') query.isFlagged = true;

    const customers = await Customer.find(query).select('-password').sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: customers.length, customers });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ── MY CUSTOMERS (unique customers who placed orders with THIS admin) ──────────
// Each customer appears ONCE. Order counts are for this admin's shop only.
export const getMyCustomers = async (req, res) => {
  try {
    const { status, isFlagged, page = 1, limit = 20 } = req.query;
    const adminId = new mongoose.Types.ObjectId(req.user.id);

    const pipeline = [
      { $match: { adminId } },
      {
        $group: {
          _id:         '$customerId',
          totalOrders: { $sum: 1 },
          buyOrders:   { $sum: { $cond: [{ $eq: ['$orderType', 'buy']  }, 1, 0] } },
          sellOrders:  { $sum: { $cond: [{ $eq: ['$orderType', 'sell'] }, 1, 0] } },
          totalSpent:  { $sum: { $ifNull: ['$finalizedAmount', '$totalAmount'] } },
          lastOrder:   { $max: '$createdAt' },
        },
      },
      { $sort: { lastOrder: -1 } },
      {
        $lookup: {
          from:         'customers',
          localField:   '_id',
          foreignField: '_id',
          as:           'customer',
        },
      },
      { $unwind: '$customer' },
    ];

    // Apply customer-level filters after lookup
    const customerFilter = {};
    if (status)               customerFilter['customer.status']    = status;
    if (isFlagged === 'true') customerFilter['customer.isFlagged'] = true;
    if (Object.keys(customerFilter).length) {
      pipeline.push({ $match: customerFilter });
    }

    // Count
    const countPipeline = [
      { $match: { adminId } },
      { $group: { _id: '$customerId' } },
      { $count: 'total' },
    ];

    // Paginate
    pipeline.push(
      { $skip: (Number(page) - 1) * Number(limit) },
      { $limit: Number(limit) }
    );

    const [rows, countResult] = await Promise.all([
      Order.aggregate(pipeline),
      Order.aggregate(countPipeline),
    ]);

    const total = countResult[0]?.total ?? 0;

    const customers = rows.map((r) => ({
      ...r.customer,
      totalOrders: r.totalOrders,
      buyOrders:   r.buyOrders,
      sellOrders:  r.sellOrders,
      totalSpent:  r.totalSpent,
      lastOrder:   r.lastOrder,
    }));

    res.status(200).json({
      success: true, total,
      page:  Number(page),
      pages: Math.ceil(total / Number(limit)),
      customers,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const approveCustomer = async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);
    if (!customer) return res.status(404).json({ message: 'Customer not found' });

    customer.isActive       = true;
    customer.status         = 'approved';
    customer.approvedBy     = req.user.id;
    customer.approvedAt     = new Date();
    customer.isActive       = true;
    customer.status         = 'approved';
    customer.approvedBy     = req.user.id;
    customer.approvedAt     = new Date();
    customer.primaryAdminId = req.user.id;
    await customer.save();

    const admin = await Admin.findById(req.user.id);
    await Notification.create({
      userId:    customer._id,
      userId:    customer._id,
      userModel: 'Customer',
      title:     'Account Approved!',
      message:   `Your account has been approved by ${admin.shopName}. You can now place orders.`,
      type:      'customer_approval',
      data:      { adminId: req.user.id, shopName: admin.shopName },
      title:     'Account Approved!',
      message:   `Your account has been approved by ${admin.shopName}. You can now place orders.`,
      type:      'customer_approval',
      data:      { adminId: req.user.id, shopName: admin.shopName },
    });

    res.status(200).json({
      success: true,
      message: 'Customer approved',
      whatsappLink: generateWhatsAppLink(
        customer.whatsappNumber || customer.phoneNumber,
        whatsAppTemplates.accountApproved(customer.name, admin.shopName)
      ),
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const rejectCustomer = async (req, res) => {
  try {
    const { reason } = req.body;
    const customer   = await Customer.findById(req.params.id);
    if (!customer) return res.status(404).json({ message: 'Customer not found' });

    customer.status   = 'rejected';
    customer.status   = 'rejected';
    customer.isActive = false;
    await customer.save();

    await Notification.create({
      userId:    customer._id,
      userId:    customer._id,
      userModel: 'Customer',
      title:     'Account Status Update',
      message:   `Your account registration has been reviewed. ${reason || 'Please contact the shop for details.'}`,
      type:      'customer_approval',
      title:     'Account Status Update',
      message:   `Your account registration has been reviewed. ${reason || 'Please contact the shop for details.'}`,
      type:      'customer_approval',
    });

    res.status(200).json({ success: true, message: 'Customer rejected' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const trustCustomer = async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);
    if (!customer) return res.status(404).json({ message: 'Customer not found' });

    customer.isTrusted  = true;
    customer.isFlagged  = false;
    customer.isTrusted  = true;
    customer.isFlagged  = false;
    customer.flagReason = null;
    customer.flaggedBy  = null;
    customer.flaggedBy  = null;
    await customer.save();

    res.status(200).json({ success: true, message: 'Customer marked as trusted. Future orders will skip approval.' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const flagCustomer = async (req, res) => {
  try {
    const { reason } = req.body;
    const customer   = await Customer.findById(req.params.id);
    if (!customer) return res.status(404).json({ message: 'Customer not found' });

    customer.isFlagged  = true;
    customer.isTrusted  = false;
    customer.flaggedBy  = req.user.id;
    customer.isFlagged  = true;
    customer.isTrusted  = false;
    customer.flaggedBy  = req.user.id;
    customer.flagReason = reason || 'Flagged as potential scam';
    customer.isActive   = false;
    customer.status     = 'rejected';
    customer.isActive   = false;
    customer.status     = 'rejected';
    await customer.save();

    const SAs = await (await import('../models/SuperAdmin.js')).default.find();
    const admin = await Admin.findById(req.user.id);
    for (const sa of SAs) {
      await Notification.create({
        userId:    sa._id,
        userId:    sa._id,
        userModel: 'SuperAdmin',
        title:     'Customer Flagged as Scam',
        message:   `${admin.shopName} flagged customer ${customer.name} as scam. Reason: ${reason || 'Not specified'}`,
        type:      'customer_flagged',
        data:      { customerId: customer._id, adminId: req.user.id },
        title:     'Customer Flagged as Scam',
        message:   `${admin.shopName} flagged customer ${customer.name} as scam. Reason: ${reason || 'Not specified'}`,
        type:      'customer_flagged',
        data:      { customerId: customer._id, adminId: req.user.id },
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
    if (status)    query.status    = status;
    if (orderType) query.orderType = orderType;

    const skip = (Number(page) - 1) * Number(limit);
    const [orders, total] = await Promise.all([
      Order.find(query)
        .populate('customerId', 'name email phoneNumber whatsappNumber isTrusted isFlagged')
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

export const approveOrder = async (req, res) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, adminId: req.user.id });
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.status !== 'pending') return res.status(400).json({ message: 'Order is not in pending state' });

    order.status     = 'approved';
    order.status     = 'approved';
    order.approvedBy = req.user.id;
    order.approvedAt = new Date();
    await order.save();

    const [customer, admin] = await Promise.all([
      Customer.findById(order.customerId),
      Admin.findById(req.user.id),
    ]);

    const completedCount = await Order.countDocuments({ customerId: order.customerId, status: 'completed' });
    if (completedCount >= 1 && !customer.isTrusted) {
      customer.isTrusted = true;
      await customer.save();
    }

    await Notification.create({
      userId:    order.customerId,
      userId:    order.customerId,
      userModel: 'Customer',
      title:     'Order Approved!',
      message:   `Your ${order.orderType} order for ${order.quantity} ${order.unit} of ${order.metalType} has been approved.`,
      type:      'order',
      data:      { orderId: order._id },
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
    const order      = await Order.findOne({ _id: req.params.id, adminId: req.user.id });
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.status !== 'pending') return res.status(400).json({ message: 'Order is not in pending state' });

    order.status          = 'rejected';
    order.status          = 'rejected';
    order.rejectionReason = reason || 'Rejected by shop';
    await order.save();

    const customer = await Customer.findById(order.customerId);
    await Notification.create({
      userId:    order.customerId,
      userId:    order.customerId,
      userModel: 'Customer',
      title:     'Order Rejected',
      message:   `Your order has been rejected. Reason: ${reason || 'Please contact the shop for details.'}`,
      type:      'order',
      data:      { orderId: order._id },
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
    order.status          = 'completed';
    order.paymentStatus   = paymentReceived ? 'paid' : 'pending';
    order.paymentTime     = new Date();
    order.finalizedAmount = finalizedAmount || order.totalAmount;
    order.priceLocked     = true;
    order.lockedAt        = new Date();
    order.priceLocked     = true;
    order.lockedAt        = new Date();
    await order.save();

    const admin = await Admin.findById(req.user.id);
    if (order.orderType === 'sell') {
      admin.totalSales  += order.finalizedAmount;
      admin.salesCount  += 1;
    } else {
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
      userId:    order.customerId,
      userModel: 'Customer',
      title:     'Transaction Completed!',
      message:   `Your transaction (Receipt: ${order.receiptNumber}) has been completed. Total: PKR ${order.finalizedAmount.toLocaleString()}`,
      type:      'order',
      data:      { orderId: order._id, receiptNumber: order.receiptNumber },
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

    if (title         !== undefined) picture.title         = title || null;
    if (description   !== undefined) picture.description   = description || null;
    if (type          !== undefined) picture.type          = type;
    if (weight        !== undefined) picture.weight        = weight ? Number(weight) : null;
    if (price         !== undefined) picture.price         = price ? Number(price) : null;
    if (showOnHomePage !== undefined) picture.showOnHomePage = showOnHomePage;
    if (showToAdmins  !== undefined) picture.showToAdmins  = showToAdmins;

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
    const admin   = await Admin.findById(adminId);
    const admin   = await Admin.findById(adminId);

    const [
      totalCustomers, pendingCustomers, trustedCustomers,
      totalOrders, pendingOrders, approvedOrders, completedOrders, rejectedOrders,
    ] = await Promise.all([
      Customer.countDocuments({ primaryAdminId: adminId }),
      Customer.countDocuments({ primaryAdminId: adminId, status: 'pending' }),
      Customer.countDocuments({ primaryAdminId: adminId, isTrusted: true }),
      Order.countDocuments({ adminId }),
      Order.countDocuments({ adminId, status: 'pending' }),
      Order.countDocuments({ adminId, status: 'approved' }),
      Order.countDocuments({ adminId, status: 'completed' }),
      Order.countDocuments({ adminId, status: 'rejected' }),
    ]);
    const [
      totalCustomers, pendingCustomers, trustedCustomers,
      totalOrders, pendingOrders, approvedOrders, completedOrders, rejectedOrders,
    ] = await Promise.all([
      Customer.countDocuments({ primaryAdminId: adminId }),
      Customer.countDocuments({ primaryAdminId: adminId, status: 'pending' }),
      Customer.countDocuments({ primaryAdminId: adminId, isTrusted: true }),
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
            _id:     { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
            count:   { $sum: 1 },
            revenue: { $sum: { $ifNull: ['$finalizedAmount', '$totalAmount'] } },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),
    ]);

    res.status(200).json({
      success: true,
      shopInfo:    { shopName: admin.shopName, totalSales: admin.totalSales, totalPurchases: admin.totalPurchases },
      customers:   { total: totalCustomers, pending: pendingCustomers, trusted: trustedCustomers },
      orders:      { total: totalOrders, pending: pendingOrders, approved: approvedOrders, completed: completedOrders, rejected: rejectedOrders },
      revenue:     { totalSales: admin.totalSales, totalPurchases: admin.totalPurchases, salesCount: admin.salesCount, purchasesCount: admin.purchasesCount },
      recentOrders,
      monthlyTrend,
    });
  } catch (error) {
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
    const { customerId, templateType } = req.body;
    const customer = await Customer.findById(customerId);
    if (!customer) return res.status(404).json({ message: 'Customer not found' });

    let message = '';
    if (templateType === 'general') {
      message = `Hello ${customer.name}, this is ${req.user.shopName}. How can we assist you?`;
    } else if (templateType === 'priceUpdate') {
      const admin            = await Admin.findById(req.user.id);
      const [goldUSD, dollarPKR] = await Promise.all([fetchGoldPriceUSD(), fetchDollarRatePKR()]);
      const base             = calculatePricePerTola(goldUSD, dollarPKR);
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