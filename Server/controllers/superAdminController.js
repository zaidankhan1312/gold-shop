import SuperAdmin from '../models/SuperAdmin.js';
import Admin from '../models/Admin.js';
import Price from '../models/Price.js';
import Currency from '../models/Currency.js';
import Customer from '../models/Customer.js';
import { 
  calculatePricePerTola, 
  applyPriceDifference,
  fetchRealTimePrices,
  fetchGoldPriceUSD,
  fetchSilverPriceUSD,
  fetchDollarRatePKR,
  fetchRiyalRatePKR,
  fetchDirhamRatePKR,
  fetchAllPrices
} from '../utils/goldpriceCalculator.js';

// @desc    Create new admin
// @route   POST /api/super-admin/admins
// @access  Private/Super Admin
export const createAdmin = async (req, res) => {
  try {
    const { name, email, password, shopName, priceDifference, phoneNumber, address } = req.body;

    // Check if admin already exists
    const adminExists = await Admin.findOne({ email });
    if (adminExists) {
      return res.status(400).json({ message: 'Admin already exists with this email' });
    }

    // Create admin
    const admin = await Admin.create({
      name,
      email,
      password,
      shopName,
      priceDifference: priceDifference || 0,
      phoneNumber: phoneNumber || null,
      address: address || null,
      createdBy: req.user.id, // Super Admin ID
    });

    res.status(201).json({
      message: 'Admin created successfully',
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        shopName: admin.shopName,
        priceDifference: admin.priceDifference,
        phoneNumber: admin.phoneNumber,
        address: admin.address,
        isActive: admin.isActive,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get all admins
// @route   GET /api/super-admin/admins
// @access  Private/Super Admin
export const getAllAdmins = async (req, res) => {
  try {
    const admins = await Admin.find()
      .select('-password')
      .sort({ createdAt: -1 });

    res.status(200).json({
      count: admins.length,
      admins,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get single admin by ID
// @route   GET /api/super-admin/admins/:id
// @access  Private/Super Admin
export const getAdminById = async (req, res) => {
  try {
    const admin = await Admin.findById(req.params.id)
      .select('-password');

    if (!admin) {
      return res.status(404).json({ message: 'Admin not found' });
    }

    res.status(200).json({ admin });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Update admin
// @route   PUT /api/super-admin/admins/:id
// @access  Private/Super Admin
export const updateAdmin = async (req, res) => {
  try {
    const { name, shopName, priceDifference, isActive, phoneNumber, address } = req.body;
    
    const admin = await Admin.findById(req.params.id);

    if (!admin) {
      return res.status(404).json({ message: 'Admin not found' });
    }

    // Update fields
    if (name) admin.name = name;
    if (shopName) admin.shopName = shopName;
    if (priceDifference !== undefined) admin.priceDifference = priceDifference;
    if (isActive !== undefined) admin.isActive = isActive;
    if (phoneNumber) admin.phoneNumber = phoneNumber;
    if (address) admin.address = address;

    await admin.save();

    res.status(200).json({
      message: 'Admin updated successfully',
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        shopName: admin.shopName,
        priceDifference: admin.priceDifference,
        phoneNumber: admin.phoneNumber,
        address: admin.address,
        isActive: admin.isActive,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Delete admin
// @route   DELETE /api/super-admin/admins/:id
// @access  Private/Super Admin
export const deleteAdmin = async (req, res) => {
  try {
    const admin = await Admin.findById(req.params.id);

    if (!admin) {
      return res.status(404).json({ message: 'Admin not found' });
    }

    await admin.deleteOne();

    res.status(200).json({ message: 'Admin deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get market price (LIVE from API)
// @route   GET /api/super-admin/market-price
// @access  Private/Super Admin
export const getMarketPrice = async (req, res) => {
  try {
    // Fetch REAL-TIME prices from APIs
    const realTimePrices = await fetchRealTimePrices();
    
    // Get the latest adjusted price from database
    const latestPrice = await Price.findOne({ type: 'gold' }).sort({ createdAt: -1 });

    res.status(200).json({
      original: {
        goldPriceUSD: realTimePrices.goldPriceUSD,
        dollarRatePKR: realTimePrices.dollarRatePKR,
        pricePerTolaPKR: realTimePrices.pricePerTolaPKR,
        lastUpdated: realTimePrices.timestamp,
      },
      adjusted: latestPrice ? {
        pricePerTolaPKR: latestPrice.adjustedPricePKR,
        difference: latestPrice.difference,
        lastUpdated: latestPrice.updatedAt,
        lastUpdatedBy: latestPrice.lastUpdatedBy,
      } : {
        message: 'No price adjustment made yet',
        suggestion: 'Use PUT /api/super-admin/market-price to add local market difference'
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ 
      message: 'Server error', 
      error: error.message,
      suggestion: 'Check API keys or internet connection for live prices'
    });
  }
};

// @desc    Update market price (add local market difference)
// @route   PUT /api/super-admin/market-price
// @access  Private/Super Admin
export const updateMarketPrice = async (req, res) => {
  try {
    const { difference } = req.body;

    if (difference === undefined) {
      return res.status(400).json({ 
        message: 'Difference value is required',
        example: { difference: 500 }
      });
    }

    // Fetch REAL-TIME current prices
    const realTimePrices = await fetchRealTimePrices();
    
    // Calculate base price per tola
    const basePricePKR = realTimePrices.pricePerTolaPKR;
    
    // Apply local market difference
    const adjustedPricePKR = applyPriceDifference(basePricePKR, difference);

    // Save to database with history
    const goldPrice = await Price.create({
      type: 'gold',
      originalPriceUSD: realTimePrices.goldPriceUSD,
      dollarRate: realTimePrices.dollarRatePKR,
      pricePerTolaPKR: basePricePKR,
      adjustedPricePKR,
      difference,
      lastUpdatedBy: req.user.id,
    });

    res.status(200).json({
      message: 'Market price updated successfully with local difference',
      data: {
        originalPrice: basePricePKR,
        adjustedPrice: adjustedPricePKR,
        difference: difference,
        formula: '(Gold USD × Dollar Rate) / 2.666 = Base PKR',
        calculation: `${realTimePrices.goldPriceUSD} × ${realTimePrices.dollarRatePKR} / 2.666 = ${basePricePKR} PKR`,
        updatedAt: goldPrice.updatedAt,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get all prices (Gold, Silver, Currencies)
// @route   GET /api/super-admin/all-prices
// @access  Private/Super Admin
export const getAllPrices = async (req, res) => {
  try {
    const livePrices = await fetchAllPrices();
    
    const latestGold = await Price.findOne({ type: 'gold' }).sort({ createdAt: -1 });
    const latestSilver = await Price.findOne({ type: 'silver' }).sort({ createdAt: -1 });
    
    const currencies = await Currency.find();
    const currencyMap = {};
    currencies.forEach(c => {
      currencyMap[c.currency] = c;
    });
    
    res.status(200).json({
      success: true,
      live: {
        gold: {
          priceUSD: livePrices.gold.priceUSD,
          pricePerTolaPKR: livePrices.gold.pricePerTolaPKR,
        },
        silver: {
          priceUSD: livePrices.silver.priceUSD,
          pricePerTolaPKR: livePrices.silver.pricePerTolaPKR,
        },
        currencies: livePrices.currencies,
        lastUpdated: livePrices.timestamp,
      },
      adjusted: {
        gold: latestGold ? {
          pricePerTolaPKR: latestGold.adjustedPricePKR,
          difference: latestGold.difference,
        } : null,
        silver: latestSilver ? {
          pricePerTolaPKR: latestSilver.adjustedPricePKR,
          difference: latestSilver.difference,
        } : null,
        currencies: {
          USD: currencyMap.USD ? {
            rate: currencyMap.USD.adjustedRate,
            difference: currencyMap.USD.difference,
          } : null,
          SAR: currencyMap.SAR ? {
            rate: currencyMap.SAR.adjustedRate,
            difference: currencyMap.SAR.difference,
          } : null,
          AED: currencyMap.AED ? {
            rate: currencyMap.AED.adjustedRate,
            difference: currencyMap.AED.difference,
          } : null,
        }
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Update Gold price with difference
// @route   PUT /api/super-admin/gold-price
// @access  Private/Super Admin
export const updateGoldPrice = async (req, res) => {
  try {
    const { difference } = req.body;
    
    if (difference === undefined) {
      return res.status(400).json({ message: 'Difference value is required' });
    }
    
    const goldPriceUSD = await fetchGoldPriceUSD();
    const dollarRatePKR = await fetchDollarRatePKR();
    const basePricePKR = calculatePricePerTola(goldPriceUSD, dollarRatePKR);
    const adjustedPricePKR = applyPriceDifference(basePricePKR, difference);
    
    const price = await Price.create({
      type: 'gold',
      originalPriceUSD: goldPriceUSD,
      dollarRate: dollarRatePKR,
      pricePerTolaPKR: basePricePKR,
      adjustedPricePKR,
      difference,
      lastUpdatedBy: req.user.id,
    });
    
    res.status(200).json({
      success: true,
      message: 'Gold price updated successfully',
      data: {
        basePrice: basePricePKR,
        adjustedPrice: adjustedPricePKR,
        difference,
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Update Silver price with difference
// @route   PUT /api/super-admin/silver-price
// @access  Private/Super Admin
export const updateSilverPrice = async (req, res) => {
  try {
    const { difference } = req.body;
    
    if (difference === undefined) {
      return res.status(400).json({ message: 'Difference value is required' });
    }
    
    const silverPriceUSD = await fetchSilverPriceUSD();
    const dollarRatePKR = await fetchDollarRatePKR();
    const basePricePKR = calculatePricePerTola(silverPriceUSD, dollarRatePKR);
    const adjustedPricePKR = applyPriceDifference(basePricePKR, difference);
    
    const price = await Price.create({
      type: 'silver',
      originalPriceUSD: silverPriceUSD,
      dollarRate: dollarRatePKR,
      pricePerTolaPKR: basePricePKR,
      adjustedPricePKR,
      difference,
      lastUpdatedBy: req.user.id,
    });
    
    res.status(200).json({
      success: true,
      message: 'Silver price updated successfully',
      data: {
        basePrice: basePricePKR,
        adjustedPrice: adjustedPricePKR,
        difference,
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Update Currency rate with difference
// @route   PUT /api/super-admin/currency/:currency
// @access  Private/Super Admin
export const updateCurrency = async (req, res) => {
  try {
    const { currency } = req.params;
    const { difference } = req.body;
    
    if (difference === undefined) {
      return res.status(400).json({ message: 'Difference value is required' });
    }
    
    let baseRate;
    let currencyName;
    
    switch(currency) {
      case 'USD':
        baseRate = await fetchDollarRatePKR();
        currencyName = 'US Dollar';
        break;
      case 'SAR':
        baseRate = await fetchRiyalRatePKR();
        currencyName = 'Saudi Riyal';
        break;
      case 'AED':
        baseRate = await fetchDirhamRatePKR();
        currencyName = 'UAE Dirham';
        break;
      default:
        return res.status(400).json({ message: 'Invalid currency. Use USD, SAR, or AED' });
    }
    
    const adjustedRate = baseRate + difference;
    
    const currencyRecord = await Currency.findOneAndUpdate(
      { currency },
      {
        name: currencyName,
        rateToPKR: baseRate,
        difference,
        adjustedRate,
        lastUpdatedBy: req.user.id,
      },
      { upsert: true, new: true }
    );
    
    res.status(200).json({
      success: true,
      message: `${currencyName} rate updated successfully`,
      data: {
        baseRate,
        adjustedRate,
        difference,
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get analytics
// @route   GET /api/super-admin/analytics
// @access  Private/Super Admin
export const getAnalytics = async (req, res) => {
  try {
    const totalAdmins = await Admin.countDocuments();
    const activeAdmins = await Admin.countDocuments({ isActive: true });
    const totalCustomers = await Customer.countDocuments();
    
    // Get price update history (last 10)
    const priceHistory = await Price.find()
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('lastUpdatedBy', 'name email');

    res.status(200).json({
      users: {
        totalAdmins,
        activeAdmins,
        inactiveAdmins: totalAdmins - activeAdmins,
        totalCustomers,
      },
      priceHistory,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};