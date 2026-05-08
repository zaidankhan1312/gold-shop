import Customer from '../models/Customer.js';
import Admin from '../models/Admin.js';
import Order from '../models/Order.js';
import Notification from '../models/Notification.js';
import Price from '../models/Price.js';
import Currency from '../models/Currency.js';
import { fetchAllPrices } from '../utils/goldpriceCalculator.js';

// @desc    Customer Registration
// @route   POST /api/customer/register
// @access  Public
export const register = async (req, res) => {
  try {
    const { name, email, password, phoneNumber, whatsappNumber, address, city } = req.body;

    // Check if customer already exists
    const existingCustomer = await Customer.findOne({ email });
    if (existingCustomer) {
      return res.status(400).json({ message: 'Customer already exists with this email' });
    }

    // Create new customer
    const customer = await Customer.create({
      name,
      email,
      password,
      phoneNumber,
      whatsappNumber: whatsappNumber || phoneNumber,
      address: address || null,
      city: city || null,
      isActive: false, // Needs admin approval
      status: 'pending',
    });

    // Notify all admins about new customer registration
    const admins = await Admin.find({ isActive: true });
    for (const admin of admins) {
      await Notification.create({
        userId: admin._id,
        userModel: 'Admin',
        title: 'New Customer Registration',
        message: `${name} has registered and is awaiting approval.`,
        type: 'customer_approval',
        data: { customerId: customer._id, customerName: name },
      });
    }

    res.status(201).json({
      success: true,
      message: 'Registration successful! Please wait for admin approval.',
      customer: {
        id: customer._id,
        name: customer.name,
        email: customer.email,
        phoneNumber: customer.phoneNumber,
        status: customer.status,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Customer Login
// @route   POST /api/customer/login
// @access  Public
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const customer = await Customer.findOne({ email });
    if (!customer) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (!customer.isActive) {
      return res.status(401).json({ 
        message: 'Account not approved yet. Please wait for admin approval.' 
      });
    }

    const isPasswordMatch = await customer.comparePassword(password);
    if (!isPasswordMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Generate JWT token
    const jwt = await import('jsonwebtoken');
    const token = jwt.default.sign(
      { id: customer._id, role: 'customer' }, 
      process.env.JWT_SECRET, 
      { expiresIn: '30d' }
    );

    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      customer: {
        id: customer._id,
        name: customer.name,
        email: customer.email,
        phoneNumber: customer.phoneNumber,
        whatsappNumber: customer.whatsappNumber,
        address: customer.address,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get all shops with their ADMIN-UPDATED prices (not real market prices)
// @route   GET /api/customer/shops
// @access  Private/Customer
export const getAllShops = async (req, res) => {
  try {
    // Get all active admins (shops)
    const admins = await Admin.find({ isActive: true })
      .select('name shopName shopLogo phoneNumber address priceDifference');

    // Get the latest ADMIN-UPDATED prices from database
    const latestGoldPrice = await Price.findOne({ type: 'gold' }).sort({ createdAt: -1 });
    const latestSilverPrice = await Price.findOne({ type: 'silver' }).sort({ createdAt: -1 });
    
    // Get ADMIN-UPDATED currency rates
    const currencies = await Currency.find();
    const currencyMap = {};
    currencies.forEach(c => {
      currencyMap[c.currency] = {
        rate: c.adjustedRate,
        difference: c.difference,
      };
    });

    // Use admin-updated prices, not live market prices
    const baseGoldPrice = latestGoldPrice ? latestGoldPrice.adjustedPricePKR : 0;
    const baseSilverPrice = latestSilverPrice ? latestSilverPrice.adjustedPricePKR : 0;

    // Calculate each shop's final prices (shop difference + admin-updated base price)
    const shops = admins.map(admin => {
      const goldFinalPrice = baseGoldPrice + (admin.priceDifference || 0);
      const silverFinalPrice = baseSilverPrice + (admin.priceDifference || 0);
      
      return {
        id: admin._id,
        shopName: admin.shopName,
        shopLogo: admin.shopLogo,
        phoneNumber: admin.phoneNumber,
        address: admin.address,
        priceDifference: admin.priceDifference || 0,
        prices: {
          gold: {
            basePrice: baseGoldPrice,
            finalPrice: goldFinalPrice,
            difference: admin.priceDifference || 0,
          },
          silver: {
            basePrice: baseSilverPrice,
            finalPrice: silverFinalPrice,
            difference: admin.priceDifference || 0,
          },
        },
      };
    });

    // Sort shops by gold price (cheapest first)
    shops.sort((a, b) => a.prices.gold.finalPrice - b.prices.gold.finalPrice);

    res.status(200).json({
      success: true,
      totalShops: shops.length,
      adminUpdatedPrices: {
        gold: {
          pricePerTolaPKR: baseGoldPrice,
          lastUpdated: latestGoldPrice?.updatedAt || null,
        },
        silver: {
          pricePerTolaPKR: baseSilverPrice,
          lastUpdated: latestSilverPrice?.updatedAt || null,
        },
        currencies: {
          USD: currencyMap.USD?.rate || null,
          SAR: currencyMap.SAR?.rate || null,
          AED: currencyMap.AED?.rate || null,
        },
      },
      shops,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get single shop details with ADMIN-UPDATED prices
// @route   GET /api/customer/shops/:id
// @access  Private/Customer
export const getShopById = async (req, res) => {
  try {
    const admin = await Admin.findById(req.params.id)
      .select('name shopName shopLogo phoneNumber address priceDifference');

    if (!admin || !admin.isActive) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    // Get ADMIN-UPDATED prices from database
    const latestGoldPrice = await Price.findOne({ type: 'gold' }).sort({ createdAt: -1 });
    const latestSilverPrice = await Price.findOne({ type: 'silver' }).sort({ createdAt: -1 });
    const currencies = await Currency.find();
    
    const currencyMap = {};
    currencies.forEach(c => {
      currencyMap[c.currency] = {
        rate: c.adjustedRate,
        difference: c.difference,
      };
    });

    const baseGoldPrice = latestGoldPrice ? latestGoldPrice.adjustedPricePKR : 0;
    const baseSilverPrice = latestSilverPrice ? latestSilverPrice.adjustedPricePKR : 0;

    const goldFinalPrice = baseGoldPrice + (admin.priceDifference || 0);
    const silverFinalPrice = baseSilverPrice + (admin.priceDifference || 0);

    res.status(200).json({
      success: true,
      shop: {
        id: admin._id,
        shopName: admin.shopName,
        shopLogo: admin.shopLogo,
        phoneNumber: admin.phoneNumber,
        address: admin.address,
        priceDifference: admin.priceDifference || 0,
        prices: {
          gold: {
            basePrice: baseGoldPrice,
            finalPrice: goldFinalPrice,
            difference: admin.priceDifference || 0,
          },
          silver: {
            basePrice: baseSilverPrice,
            finalPrice: silverFinalPrice,
            difference: admin.priceDifference || 0,
          },
        },
      },
      currencyRates: {
        USD: currencyMap.USD?.rate || null,
        SAR: currencyMap.SAR?.rate || null,
        AED: currencyMap.AED?.rate || null,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Place order (Buy/Sell Gold, Silver, or Currencies)
// @route   POST /api/customer/orders
// @access  Private/Customer
export const placeOrder = async (req, res) => {
  try {
    const { adminId, items, paymentMethod, notes, orderType } = req.body;

    // Get admin details
    const admin = await Admin.findById(adminId);
    if (!admin || !admin.isActive) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    // Get ADMIN-UPDATED prices from database
    const latestGoldPrice = await Price.findOne({ type: 'gold' }).sort({ createdAt: -1 });
    const latestSilverPrice = await Price.findOne({ type: 'silver' }).sort({ createdAt: -1 });
    const currencies = await Currency.find();
    
    const currencyMap = {};
    currencies.forEach(c => {
      currencyMap[c.currency] = c.adjustedRate;
    });

    const baseGoldPrice = latestGoldPrice ? latestGoldPrice.adjustedPricePKR : 0;
    const baseSilverPrice = latestSilverPrice ? latestSilverPrice.adjustedPricePKR : 0;

    // Calculate order total
    let totalAmount = 0;
    const orderItems = [];

    for (const item of items) {
      let finalPrice;
      
      if (item.type === 'gold') {
        finalPrice = baseGoldPrice + (admin.priceDifference || 0);
      } else if (item.type === 'silver') {
        finalPrice = baseSilverPrice + (admin.priceDifference || 0);
      } else if (item.type === 'USD') {
        finalPrice = currencyMap.USD || 0;
      } else if (item.type === 'SAR') {
        finalPrice = currencyMap.SAR || 0;
      } else if (item.type === 'AED') {
        finalPrice = currencyMap.AED || 0;
      } else {
        return res.status(400).json({ message: 'Invalid item type. Use: gold, silver, USD, SAR, AED' });
      }

      const itemTotal = finalPrice * item.quantity;
      totalAmount += itemTotal;

      orderItems.push({
        type: item.type,
        quantity: item.quantity,
        rate: finalPrice,
        totalPrice: itemTotal,
      });
    }

    // Create order
    const order = await Order.create({
      customerId: req.user.id,
      adminId: adminId,
      items: orderItems,
      totalAmount: totalAmount,
      paymentMethod: paymentMethod || 'cash',
      notes: notes || null,
      orderType: orderType || 'buy', // buy or sell
      status: 'pending',
    });

    // Send notification to admin
    await Notification.create({
      userId: adminId,
      userModel: 'Admin',
      title: 'New Order Received',
      message: `New order #${order._id} from ${req.user.name} for Rs. ${totalAmount.toFixed(2)}`,
      type: 'order',
      data: { 
        orderId: order._id, 
        customerId: req.user.id,
        customerName: req.user.name,
        totalAmount: totalAmount,
      },
    });

    // Send notification to customer
    await Notification.create({
      userId: req.user.id,
      userModel: 'Customer',
      title: 'Order Placed Successfully',
      message: `Your order #${order._id} has been placed. Waiting for shop approval.`,
      type: 'order',
      data: { orderId: order._id, totalAmount: totalAmount },
    });

    res.status(201).json({
      success: true,
      message: 'Order placed successfully',
      order: {
        id: order._id,
        items: order.items,
        totalAmount: order.totalAmount,
        status: order.status,
        createdAt: order.createdAt,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get customer orders
// @route   GET /api/customer/orders
// @access  Private/Customer
export const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ customerId: req.user.id })
      .populate('adminId', 'shopName shopLogo phoneNumber')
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

// @desc    Get single order details
// @route   GET /api/customer/orders/:id
// @access  Private/Customer
export const getOrderById = async (req, res) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, customerId: req.user.id })
      .populate('adminId', 'shopName shopLogo phoneNumber address');

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    res.status(200).json({
      success: true,
      order,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get customer notifications
// @route   GET /api/customer/notifications
// @access  Private/Customer
export const getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({ 
      userId: req.user.id, 
      userModel: 'Customer' 
    })
    .sort({ createdAt: -1 })
    .limit(50);

    const unreadCount = await Notification.countDocuments({ 
      userId: req.user.id, 
      userModel: 'Customer',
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
// @route   PUT /api/customer/notifications/:id/read
// @access  Private/Customer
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

// @desc    Update customer profile
// @route   PUT /api/customer/profile
// @access  Private/Customer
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
      message: 'Profile updated successfully',
      customer: {
        name: customer.name,
        email: customer.email,
        phoneNumber: customer.phoneNumber,
        whatsappNumber: customer.whatsappNumber,
        address: customer.address,
        city: customer.city,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get WhatsApp contact for shop
// @route   GET /api/customer/shops/:id/whatsapp
// @access  Private/Customer
export const getWhatsAppContact = async (req, res) => {
  try {
    const admin = await Admin.findById(req.params.id);
    
    if (!admin || !admin.isActive) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    // Get the customer's WhatsApp number
    const customer = await Customer.findById(req.user.id);
    const customerWhatsApp = customer.whatsappNumber || customer.phoneNumber;

    res.status(200).json({
      success: true,
      shopWhatsApp: admin.phoneNumber,
      customerWhatsApp: customerWhatsApp,
      whatsappLink: `https://wa.me/${admin.phoneNumber.replace(/[^0-9]/g, '')}`,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};