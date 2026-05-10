// ============================================================
// controllers/publicController.js  — No auth required (home page)
// ============================================================
import Admin from '../models/Admin.js';
import SuperAdmin from '../models/SuperAdmin.js';
import Picture from '../models/Picture.js';
import Currency from '../models/Currency.js';
import { fetchAllPrices, applyPriceDifference } from '../utils/goldPriceCalculator.js';
import { generateWhatsAppLink } from '../utils/whatsapp.js';

export const getHomePage = async (req, res) => {
  try {
    const [admins, livePrices, currencies, pictures] = await Promise.all([
      Admin.find({ isActive: true }).select('shopName shopLogo phoneNumber whatsappNumber address city diff_24k diff_2385k'),
      fetchAllPrices(),
      Currency.find(),
      Picture.find({ showOnHomePage: true, isActive: true }).sort({ createdAt: -1 }).limit(20),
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
      address: a.address,
      city: a.city,
      prices: {
        gold_24k: applyPriceDifference(basePKR_24k, a.diff_24k),
        gold_2385k: applyPriceDifference(base2385, a.diff_2385k),
        diff_24k: a.diff_24k,
        diff_2385k: a.diff_2385k,
      },
      whatsappLink: generateWhatsAppLink(a.whatsappNumber || a.phoneNumber || '', `Hello ${a.shopName}, I would like to inquire about gold prices.`),
    }));

    const adjustedCurrencies = Object.fromEntries(
      Object.entries(livePrices.currencies).map(([code, data]) => {
        const dbC = currencyMap[code];
        return [code, { ...data, adjustedRate: data.rate + (dbC?.difference || 0) }];
      })
    );

    res.status(200).json({
      success: true,
      marketPrices: {
        gold: {
          per_oz_USD: livePrices.gold.priceUSD,
          per_tola_PKR_24k: basePKR_24k,
          per_tola_PKR_2385k: base2385,
        },
        silver: {
          per_oz_USD: livePrices.silver.priceUSD,
          per_tola_PKR: livePrices.silver.pricePerTolaPKR,
        },
        currencies: adjustedCurrencies,
        lastUpdated: livePrices.timestamp,
      },
      shops,
      pictures,
      policy: 'Price locked at time of payment. If payment is not received promptly, current market price applies at time of visit.',
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const getLivePrices = async (req, res) => {
  try {
    const [livePrices, currencies] = await Promise.all([fetchAllPrices(), Currency.find()]);
    const currencyMap = {};
    currencies.forEach(c => { currencyMap[c.currency] = c; });

    const basePKR_24k = livePrices.gold.pricePerTolaPKR;
    const base2385 = Math.round((basePKR_24k * (23.85 / 24)) * 100) / 100;

    res.status(200).json({
      success: true,
      gold: {
        priceUSD: livePrices.gold.priceUSD,
        pricePerTola_24k_PKR: basePKR_24k,
        pricePerTola_2385k_PKR: base2385,
      },
      silver: {
        priceUSD: livePrices.silver.priceUSD,
        pricePerTolaPKR: livePrices.silver.pricePerTolaPKR,
      },
      currencies: Object.fromEntries(
        Object.entries(livePrices.currencies).map(([code, data]) => {
          const dbC = currencyMap[code];
          return [code, { ...data, adjustedRate: data.rate + (dbC?.difference || 0) }];
        })
      ),
      timestamp: livePrices.timestamp,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};