// ============================================================
// utils/goldPriceCalculator.js
// ============================================================
// PRODUCTION RULES:
//  1. Never return a hardcoded price — throw so the caller shows an error.
//  2. Always log which API succeeded so you can monitor health.
//  3. Cache aggressively (5 min) to avoid hammering free-tier limits.
// ============================================================

import axios from 'axios';

// ─── Constants ────────────────────────────────────────────────────────────────

export const TOLA_IN_GRAMS   = 11.6638;          // 1 tola = 11.6638 g (standard)
export const TROY_OZ_IN_GRAMS = 31.1035;         // 1 troy oz = 31.1035 g
export const TOLA_DIVISOR    = TROY_OZ_IN_GRAMS / TOLA_IN_GRAMS; // ~2.6667

// ─── Simple in-memory cache ───────────────────────────────────────────────────

const cache = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

function fromCache(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.ts > CACHE_TTL_MS) { cache.delete(key); return null; }
  return entry.value;
}
function toCache(key, value) {
  cache.set(key, { value, ts: Date.now() });
  return value;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

// Axios instance with strict timeout
const http = axios.create({ timeout: 10_000 });

async function tryAPIs(label, attempts) {
  const errors = [];
  for (const { name, fn } of attempts) {
    try {
      const value = await fn();
      if (value != null && isFinite(value) && value > 0) {
        console.log(`✅ [${label}] via ${name}: ${value}`);
        return value;
      }
    } catch (e) {
      const msg = e?.response?.status
        ? `HTTP ${e.response.status}`
        : e?.message ?? String(e);
      console.warn(`⚠️  [${label}] ${name} failed: ${msg}`);
      errors.push(`${name}: ${msg}`);
    }
  }
  // ALL APIs failed — do NOT fall back to a hardcoded value.
  throw new Error(`[${label}] All price sources failed:\n${errors.join('\n')}`);
}

// ─── Core formula ─────────────────────────────────────────────────────────────

export const calculatePricePerTola = (priceUSD, dollarRatePKR) =>
  Math.round(((priceUSD * dollarRatePKR) / TOLA_DIVISOR) * 100) / 100;

export const applyPriceDifference = (basePKR, difference) =>
  Math.round((basePKR + (difference ?? 0)) * 100) / 100;

export const convertQuantity = (quantity, unit) => {
  if (unit === 'tola') {
    return { tola: quantity, gram: Math.round(quantity * TOLA_IN_GRAMS * 100) / 100 };
  }
  return { tola: Math.round((quantity / TOLA_IN_GRAMS) * 10_000) / 10_000, gram: quantity };
};

export const calculateTotalPrice = (quantity, unit, pricePerTola) => {
  const { tola } = convertQuantity(quantity, unit);
  return Math.round(tola * pricePerTola * 100) / 100;
};

// ─── Gold (USD / troy oz) ─────────────────────────────────────────────────────
//
// Priority:
//  1. GoldAPI.io  — requires GOLDAPI_KEY in .env (free tier: 1 req/min, 100/day)
//     https://www.goldapi.io  → free plan is enough for a dashboard that refreshes every 5 min
//  2. Metals-API  — requires METALS_API_KEY in .env (free tier: 100/month)
//     https://metals-api.com
//  3. Yahoo Finance GC=F futures (unofficial — no key needed but unreliable)
//     Used only as a last resort; logs a warning every time.

export const fetchGoldPriceUSD = async () => {
  const cacheKey = 'gold_usd';
  const cached = fromCache(cacheKey);
  if (cached) return cached;

  const value = await tryAPIs('Gold USD/oz', [
    {
      name: 'GoldAPI.io',
      fn: async () => {
        if (!process.env.GOLDAPI_KEY) throw new Error('GOLDAPI_KEY not set');
        const r = await http.get('https://www.goldapi.io/api/XAU/USD', {
          headers: { 'x-access-token': process.env.GOLDAPI_KEY, 'Content-Type': 'application/json' },
        });
        return r.data?.price; // USD per troy oz, spot price
      },
    },
    {
      name: 'Metals-API',
      fn: async () => {
        if (!process.env.METALS_API_KEY) throw new Error('METALS_API_KEY not set');
        const r = await http.get('https://metals-api.com/api/latest', {
          params: { access_key: process.env.METALS_API_KEY, base: 'USD', symbols: 'XAU' },
        });
        // rates.XAU = oz per USD → invert
        const xau = r.data?.rates?.XAU;
        return xau ? 1 / xau : null;
      },
    },
    {
      name: 'Yahoo Finance GC=F (last resort)',
      fn: async () => {
        console.warn('⚠️  Using Yahoo Finance GC=F — unreliable, add a proper API key!');
        const r = await http.get('https://query1.finance.yahoo.com/v8/finance/chart/GC=F');
        return r.data?.chart?.result?.[0]?.meta?.regularMarketPrice;
      },
    },
  ]);

  return toCache(cacheKey, value);
};

// ─── Silver (USD / troy oz) ───────────────────────────────────────────────────
//
// Priority:
//  1. GoldAPI.io  (same key, supports XAG)
//  2. Metals-API  (same key, supports XAG)
//  3. Yahoo Finance SI=F (last resort)

export const fetchSilverPriceUSD = async () => {
  const cacheKey = 'silver_usd';
  const cached = fromCache(cacheKey);
  if (cached) return cached;

  const value = await tryAPIs('Silver USD/oz', [
    {
      name: 'GoldAPI.io',
      fn: async () => {
        if (!process.env.GOLDAPI_KEY) throw new Error('GOLDAPI_KEY not set');
        const r = await http.get('https://www.goldapi.io/api/XAG/USD', {
          headers: { 'x-access-token': process.env.GOLDAPI_KEY, 'Content-Type': 'application/json' },
        });
        return r.data?.price;
      },
    },
    {
      name: 'Metals-API',
      fn: async () => {
        if (!process.env.METALS_API_KEY) throw new Error('METALS_API_KEY not set');
        const r = await http.get('https://metals-api.com/api/latest', {
          params: { access_key: process.env.METALS_API_KEY, base: 'USD', symbols: 'XAG' },
        });
        const xag = r.data?.rates?.XAG;
        return xag ? 1 / xag : null;
      },
    },
    {
      name: 'Yahoo Finance SI=F (last resort)',
      fn: async () => {
        console.warn('⚠️  Using Yahoo Finance SI=F — unreliable, add a proper API key!');
        const r = await http.get('https://query1.finance.yahoo.com/v8/finance/chart/SI=F');
        return r.data?.chart?.result?.[0]?.meta?.regularMarketPrice;
      },
    },
  ]);

  return toCache(cacheKey, value);
};

// ─── Currency rates (PKR per 1 foreign unit) ──────────────────────────────────
//
// Priority:
//  1. ExchangeRate-API (free tier: 1500 req/month, no key needed for v4)
//  2. Open Exchange Rates — requires OPENEXCHANGE_APP_ID in .env (free: 1000/month)
//     https://openexchangerates.org
//  3. Fawaz Ahmed CDN (no key, updated daily — good last resort)

async function fetchPKRRate(foreignCode) {
  const cacheKey = `fx_${foreignCode}_PKR`;
  const cached = fromCache(cacheKey);
  if (cached) return cached;

  const value = await tryAPIs(`${foreignCode}/PKR`, [
    {
      name: 'ExchangeRate-API v4',
      fn: async () => {
        const r = await http.get(`https://api.exchangerate-api.com/v4/latest/${foreignCode}`);
        return r.data?.rates?.PKR;
      },
    },
    {
      name: 'Open Exchange Rates',
      fn: async () => {
        if (!process.env.OPENEXCHANGE_APP_ID) throw new Error('OPENEXCHANGE_APP_ID not set');
        // OER base is always USD on free plan, so fetch USD rates then cross
        const r = await http.get('https://openexchangerates.org/api/latest.json', {
          params: { app_id: process.env.OPENEXCHANGE_APP_ID, symbols: `PKR,${foreignCode}` },
        });
        const pkrPerUSD = r.data?.rates?.PKR;
        const foreignPerUSD = r.data?.rates?.[foreignCode];
        if (!pkrPerUSD || !foreignPerUSD) return null;
        return pkrPerUSD / foreignPerUSD; // PKR per 1 foreign unit
      },
    },
    {
      name: 'Fawaz CDN (daily)',
      fn: async () => {
        const code = foreignCode.toLowerCase();
        const r = await http.get(
          `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/${code}.json`
        );
        return r.data?.[code]?.pkr;
      },
    },
  ]);

  return toCache(cacheKey, value);
}

export const fetchDollarRatePKR  = () => fetchPKRRate('USD');
export const fetchRiyalRatePKR   = () => fetchPKRRate('SAR');
export const fetchDirhamRatePKR  = () => fetchPKRRate('AED');
export const fetchEurRatePKR     = () => fetchPKRRate('EUR');
export const fetchGBPRatePKR     = () => fetchPKRRate('GBP');

// ─── Fetch everything at once ─────────────────────────────────────────────────

export const fetchAllPrices = async () => {
  console.log('🔄 Fetching all live prices…');

  // Run in parallel; if any single fetch throws, the whole call throws.
  // The controller catches this and returns 503 so the frontend shows a real error.
  const [goldUSD, silverUSD, dollarPKR, sarPKR, aedPKR, eurPKR, gbpPKR] = await Promise.all([
    fetchGoldPriceUSD(),
    fetchSilverPriceUSD(),
    fetchDollarRatePKR(),
    fetchRiyalRatePKR(),
    fetchDirhamRatePKR(),
    fetchEurRatePKR(),
    fetchGBPRatePKR(),
  ]);

  const goldPerTolaPKR   = calculatePricePerTola(goldUSD, dollarPKR);
  const silverPerTolaPKR = calculatePricePerTola(silverUSD, dollarPKR);

  // 23.85K base = 24K base × (23.85 / 24)
  const gold2385PerTolaPKR = Math.round((goldPerTolaPKR * (23.85 / 24)) * 100) / 100;

  return {
    gold: {
      priceUSD:          goldUSD,           // USD / troy oz
      pricePerTolaPKR:   goldPerTolaPKR,    // PKR / tola (24K base)
      price2385PerTolaPKR: gold2385PerTolaPKR, // PKR / tola (23.85K base)
    },
    silver: {
      priceUSD:        silverUSD,
      pricePerTolaPKR: silverPerTolaPKR,
    },
    currencies: {
      USD: { rate: dollarPKR, name: 'US Dollar',      symbol: '$',   code: 'USD' },
      SAR: { rate: sarPKR,    name: 'Saudi Riyal',    symbol: '﷼',   code: 'SAR' },
      AED: { rate: aedPKR,    name: 'UAE Dirham',     symbol: 'د.إ', code: 'AED' },
      EUR: { rate: eurPKR,    name: 'Euro',           symbol: '€',   code: 'EUR' },
      GBP: { rate: gbpPKR,    name: 'British Pound',  symbol: '£',   code: 'GBP' },
    },
    timestamp: new Date(),
  };
};