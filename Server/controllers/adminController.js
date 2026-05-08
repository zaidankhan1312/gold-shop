import Admin from '../models/Admin.js';
import Price from '../models/Price.js';
import Currency from '../models/Currency.js';
import Picture from '../models/Picture.js';
import Customer from '../models/Customer.js';
import Order from '../models/Order.js';
import Notification from '../models/Notification.js';
import { v2 as cloudinary } from 'cloudinary';
import { 
  calculatePricePerTola, 
  fetchAllPrices,
  fetchGoldPriceUSD,
  fetchSilverPriceUSD,
  fetchDollarRatePKR,
  fetchRiyalRatePKR,
  fetchDirhamRatePKR
} from '../utils/goldpriceCalculator.js';

// @desc    Get admin dashboard data
// @route   GET /api/admin/dashboard
// @access  Private/Admin
export const getDashboard = async (req, res) => {
  try {
    const adminId = req.user.id;
    
    // Get live prices
    const livePrices = await fetchAllPrices();
    
    // Get admin's current difference
    const admin = await Admin.findById(adminId);
    
    // Calculate admin's final prices
    const goldFinalPrice = livePrices.gold.pricePerTolaPKR + (admin.priceDifference || 0);
    const silverFinalPrice = livePrices.silver.pricePerTolaPKR + (admin.priceDifference || 0);
    
    // Get currency rates with admin's difference (optional)
    const currencies = await Currency.find();
    const currencyMap = {};
    currencies.forEach(c => {
      currencyMap[c.currency] = {
        baseRate: c.rateToPKR,
        adjustedRate: c.adjustedRate,
        difference: c.difference,
      };
    });
    
    res.status(200).json({
      success: true,
      livePrices: {
        gold: {
          priceUSD: livePrices.gold.priceUSD,
          basePricePKR: livePrices.gold.pricePerTolaPKR,
          finalPricePKR: goldFinalPrice,
          yourDifference: admin.priceDifference || 0,
        },
        silver: {
          priceUSD: livePrices.silver.priceUSD,
          basePricePKR: livePrices.silver.pricePerTolaPKR,
          finalPricePKR: silverFinalPrice,
          yourDifference: admin.priceDifference || 0,
        },
        currencies: {
          USD: {
            rate: livePrices.currencies.USD.rate,
            adjustedRate: currencyMap.USD?.adjustedRate || livePrices.currencies.USD.rate,
          },
          SAR: {
            rate: livePrices.currencies.SAR.rate,
            adjustedRate: currencyMap.SAR?.adjustedRate || livePrices.currencies.SAR.rate,
          },
          AED: {
            rate: livePrices.currencies.AED.rate,
            adjustedRate: currencyMap.AED?.adjustedRate || livePrices.currencies.AED.rate,
          },
        },
        lastUpdated: livePrices.timestamp,
      },
      shopInfo: {
        name: admin.shopName,
        logo: admin.shopLogo,
        phone: admin.phoneNumber,
        address: admin.address,
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Update admin's price difference
// @route   PUT /api/admin/price-difference
// @access  Private/Admin
export const updatePriceDifference = async (req, res) => {
  try {
    const { difference } = req.body;
    
    if (difference === undefined) {
      return res.status(400).json({ message: 'Difference value is required' });
    }
    
    const admin = await Admin.findById(req.user.id);
    admin.priceDifference = difference;
    await admin.save();
    
    // Get live prices to show updated final price
    const livePrices = await fetchAllPrices();
    const goldFinalPrice = livePrices.gold.pricePerTolaPKR + difference;
    const silverFinalPrice = livePrices.silver.pricePerTolaPKR + difference;
    
    res.status(200).json({
      success: true,
      message: 'Price difference updated successfully',
      data: {
        yourDifference: difference,
        goldFinalPrice: goldFinalPrice,
        silverFinalPrice: silverFinalPrice,
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Upload picture to Cloudinary (gold/silver)
// @route   POST /api/admin/pictures
// @access  Private/Admin
export const uploadPicture = async (req, res) => {
  try {
    // Check if file was uploaded
    if (!req.file) {
      return res.status(400).json({ message: 'Please upload an image file' });
    }
    
    const { title, description, type, weight, price } = req.body;
    
    // req.file.path contains the Cloudinary URL
    // req.file.filename contains the public ID
    const imageUrl = req.file.path;
    const cloudinaryPublicId = req.file.filename;
    
    const picture = await Picture.create({
      adminId: req.user.id,
      imageUrl: imageUrl,
      cloudinaryPublicId: cloudinaryPublicId,
      title: title || null,
      description: description || null,
      type: type || 'gold',
      weight: weight || null,
      price: price || null,
    });
    
    res.status(201).json({
      success: true,
      message: 'Picture uploaded successfully to Cloudinary',
      picture,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get all pictures of admin
// @route   GET /api/admin/pictures
// @access  Private/Admin
export const getPictures = async (req, res) => {
  try {
    const pictures = await Picture.find({ adminId: req.user.id, isActive: true })
      .sort({ createdAt: -1 });
    
    res.status(200).json({
      success: true,
      count: pictures.length,
      pictures,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Delete picture from Cloudinary
// @route   DELETE /api/admin/pictures/:id
// @access  Private/Admin
export const deletePicture = async (req, res) => {
  try {
    const picture = await Picture.findOne({ _id: req.params.id, adminId: req.user.id });
    
    if (!picture) {
      return res.status(404).json({ message: 'Picture not found' });
    }
    
    // Delete from Cloudinary if public ID exists
    if (picture.cloudinaryPublicId) {
      await cloudinary.uploader.destroy(picture.cloudinaryPublicId);
    }
    
    // Soft delete from database
    picture.isActive = false;
    await picture.save();
    
    res.status(200).json({
      success: true,
      message: 'Picture deleted successfully from Cloudinary',
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get pending customers (awaiting approval)
// @route   GET /api/admin/pending-customers
// @access  Private/Admin
export const getPendingCustomers = async (req, res) => {
  try {
    const pendingCustomers = await Customer.find({ 
      isActive: false,
      status: 'pending'
    }).select('-password');
    
    res.status(200).json({
      success: true,
      count: pendingCustomers.length,
      customers: pendingCustomers,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Approve customer
// @route   PUT /api/admin/approve-customer/:id
// @access  Private/Admin
export const approveCustomer = async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);
    
    if (!customer) {
      return res.status(404).json({ message: 'Customer not found' });
    }
    
    customer.isActive = true;
    customer.status = 'approved';
    customer.approvedBy = req.user.id;
    customer.approvedAt = new Date();
    await customer.save();
    
    // Create notification for customer
    await Notification.create({
      userId: customer._id,
      userModel: 'Customer',
      title: 'Account Approved',
      message: `Your account has been approved by ${req.user.shopName}. You can now place orders.`,
      type: 'customer_approval',
      data: { adminId: req.user.id, shopName: req.user.shopName }
    });
    
    res.status(200).json({
      success: true,
      message: 'Customer approved successfully',
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get all customers
// @route   GET /api/admin/customers
// @access  Private/Admin
export const getAllCustomers = async (req, res) => {
  try {
    const customers = await Customer.find({ isActive: true })
      .select('-password')
      .sort({ createdAt: -1 });
    
    res.status(200).json({
      success: true,
      count: customers.length,
      customers,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get orders (pending & approved)
// @route   GET /api/admin/orders
// @access  Private/Admin
export const getOrders = async (req, res) => {
  try {
    const { status } = req.query;
    const query = { adminId: req.user.id };
    
    if (status) {
      query.status = status;
    }
    
    const orders = await Order.find(query)
      .populate('customerId', 'name email phoneNumber')
      .sort({ createdAt: -1 });
    
    res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Approve order
// @route   PUT /api/admin/approve-order/:id
// @access  Private/Admin
export const approveOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    
    order.status = 'approved';
    order.approvedBy = req.user.id;
    order.approvedAt = new Date();
    await order.save();
    
    // Create notification for customer
    await Notification.create({
      userId: order.customerId,
      userModel: 'Customer',
      title: 'Order Approved',
      message: `Your order #${order._id} has been approved by ${req.user.shopName}.`,
      type: 'order',
      data: { orderId: order._id, adminId: req.user.id }
    });
    
    res.status(200).json({
      success: true,
      message: 'Order approved successfully',
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get admin analytics
// @route   GET /api/admin/analytics
// @access  Private/Admin
export const getAnalytics = async (req, res) => {
  try {
    const adminId = req.user.id;
    
    // Customer statistics
    const totalCustomers = await Customer.countDocuments({ isActive: true });
    const pendingCustomers = await Customer.countDocuments({ isActive: false, status: 'pending' });
    
    // Order statistics
    const totalOrders = await Order.countDocuments({ adminId });
    const pendingOrders = await Order.countDocuments({ adminId, status: 'pending' });
    const approvedOrders = await Order.countDocuments({ adminId, status: 'approved' });
    const completedOrders = await Order.countDocuments({ adminId, status: 'completed' });
    
    // Revenue calculation
    const completedOrdersData = await Order.find({ adminId, status: 'completed' });
    const totalRevenue = completedOrdersData.reduce((sum, order) => sum + order.totalAmount, 0);
    
    // Picture statistics
    const totalPictures = await Picture.countDocuments({ adminId, isActive: true });
    
    // Recent orders (last 10)
    const recentOrders = await Order.find({ adminId })
      .populate('customerId', 'name email')
      .sort({ createdAt: -1 })
      .limit(10);
    
    // Recent customers (last 10)
    const recentCustomers = await Customer.find({ isActive: true })
      .select('name email phoneNumber createdAt')
      .sort({ createdAt: -1 })
      .limit(10);
    
    res.status(200).json({
      success: true,
      customers: {
        total: totalCustomers,
        pending: pendingCustomers,
        active: totalCustomers - pendingCustomers,
      },
      orders: {
        total: totalOrders,
        pending: pendingOrders,
        approved: approvedOrders,
        completed: completedOrders,
      },
      revenue: {
        total: totalRevenue,
        averagePerOrder: totalOrders > 0 ? totalRevenue / totalOrders : 0,
      },
      pictures: {
        total: totalPictures,
      },
      recentOrders,
      recentCustomers,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get admin notifications
// @route   GET /api/admin/notifications
// @access  Private/Admin
export const getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({ 
      userId: req.user.id, 
      userModel: 'Admin' 
    })
    .sort({ createdAt: -1 })
    .limit(50);
    
    const unreadCount = await Notification.countDocuments({ 
      userId: req.user.id, 
      userModel: 'Admin',
      isRead: false 
    });
    
    res.status(200).json({
      success: true,
      unreadCount,
      notifications,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Mark notification as read
// @route   PUT /api/admin/notifications/:id/read
// @access  Private/Admin
export const markNotificationRead = async (req, res) => {
  try {
    const notification = await Notification.findOne({ 
      _id: req.params.id, 
      userId: req.user.id 
    });
    
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }
    
    notification.isRead = true;
    await notification.save();
    
    res.status(200).json({
      success: true,
      message: 'Notification marked as read',
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};