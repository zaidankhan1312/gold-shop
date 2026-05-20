// ============================================================
// utils/goldPriceCalculator.js
// ============================================================
// FREE APIs USED (no paid key required for basic use):
//
//  GOLD/SILVER PRICE (USD/oz) — tried in order:
//   1. GoldPrice.org       — free, no key, Pakistan-focused Asian market
//   2. MetalpriceAPI.com   — free tier (100 req/mo), direct PKR support
//   3. Yahoo Finance GC=F  — free, reliable fallback, no key needed
//   4. Fawaz CDN metals    — free CDN, daily updated, no key needed
//
//  PKR EXCHANGE RATES — tried in order:
//   1. ExchangeRate-API v4 — free, no key, 1500 req/mo
//   2. Fawaz CDN currency  — free CDN, daily updated, no key needed
//   3. Open Exchange Rates — free tier (needs free signup key)
//
// LIVE PRICE STRATEGY:
//   - Poll every 30 seconds (gold markets update ~1 min intervals)
//   - Stale-while-revalidate for zero-latency reads
//   - Circuit breaker to protect against API outages
//   - Single shared cache — 100 shops get identical snapshots
// ============================================================

import axios from 'axios';


// ─── Constants ────────────────────────────────────────────────────────────────

export const TOLA_IN_GRAMS    = 11.6638;
export const TROY_OZ_IN_GRAMS = 31.1035;
export const TOLA_DIVISOR     = TROY_OZ_IN_GRAMS / TOLA_IN_GRAMS;  // ~2.6667

// ─── Cache & polling config ───────────────────────────────────────────────────

const LIVE_POLL_MS       = 30 * 1000;       // poll every 30 sec for live prices
const CACHE_TTL_MS       = 35 * 1000;       // fresh window (slightly > poll interval)
const STALE_TTL_MS       = 5 * 60 * 1000;  // serve stale for up to 5 min on error
const CIRCUIT_OPEN_MS    = 60 * 1000;       // circuit breaker cooldown: 1 min
const MAX_FAILURES       = 3;               // failures before circuit opens

// ─── In-memory cache ──────────────────────────────────────────────────────────

const cache = new Map();

function fromCache(key) {
  const entry = cache.get(key);
  if (!entry) return { fresh: null, stale: null };
  const age = Date.now() - entry.ts;
  if (age <= CACHE_TTL_MS)  return { fresh: entry.value, stale: null };
  if (age <= STALE_TTL_MS)  return { fresh: null, stale: entry.value };
  cache.delete(key);
  return { fresh: null, stale: null };
}

function toCache(key, value) {
  cache.set(key, { value, ts: Date.now() });
  return value;
}

// ─── Circuit breaker ──────────────────────────────────────────────────────────

const circuitBreaker = {
  failures: 0,
  openedAt: null,
  isOpen() {
    if (!this.openedAt) return false;
    if (Date.now() - this.openedAt > CIRCUIT_OPEN_MS) {
      this.failures = 0;
      this.openedAt = null;
      console.log('⚡ Circuit breaker half-open — allowing retry');
      return false;
    }
    return true;
  },
  recordSuccess() {
    this.failures = 0;
    this.openedAt = null;
  },
  recordFailure() {
    this.failures += 1;
    if (this.failures >= MAX_FAILURES) {
      this.openedAt = Date.now();
      console.error(`🔴 Circuit breaker OPEN (${this.failures} failures). Cooling down 1 min.`);
    }
  },
};

// ─── HTTP client ──────────────────────────────────────────────────────────────

const http = axios.create({ timeout: 8_000 });

// ─── API fallback runner ──────────────────────────────────────────────────────

async function tryAPIs(label, attempts) {
  const errors = [];
  for (const { name, fn } of attempts) {
    try {
      const value = await fn();
      if (value != null && isFinite(value) && value > 0) {
        console.log(`✅ [${label}] via ${name}: ${value}`);
        return value;
      }
      errors.push(`${name}: invalid value (${value})`);
    } catch (e) {
      const msg = e?.response?.status
        ? `HTTP ${e.response.status}`
        : e?.message ?? String(e);
      console.warn(`⚠️  [${label}] ${name} failed: ${msg}`);
      errors.push(`${name}: ${msg}`);
    }
  }
  throw new Error(`[${label}] All sources failed:\n${errors.join('\n')}`);
}

// ─── Core formula ─────────────────────────────────────────────────────────────

export const calculatePricePerTola = (priceUSD, dollarRatePKR) =>
  Math.round(((priceUSD * dollarRatePKR) / TOLA_DIVISOR) * 100) / 100;

export const applyPriceDifference = (basePKR, difference) =>
  Math.round((basePKR + (difference ?? 0)) * 100) / 100;

export const convertQuantity = (quantity, unit) => {
  if (unit === 'tola') {
    return {
      tola: quantity,
      gram: Math.round(quantity * TOLA_IN_GRAMS * 100) / 100,
    };
  }
  return {
    tola: Math.round((quantity / TOLA_IN_GRAMS) * 10_000) / 10_000,
    gram: quantity,
  };
};

export const calculateTotalPrice = (quantity, unit, pricePerTola) => {
  const { tola } = convertQuantity(quantity, unit);
  return Math.round(tola * pricePerTola * 100) / 100;
};

// ─── Gold price (USD/troy oz) ─────────────────────────────────────────────────
//
//  API 1: GoldPrice.org — free, no key, Asian market focused
//    Returns price in USD per troy oz.
//    Endpoint: https://data-asg.goldprice.org/dbXRates/USD
//    Response: { items: [{ xauPrice: 3300.5, ... }] }
//
//  API 2: MetalpriceAPI.com — free tier (100 req/mo), no key for basic
//    Returns XAU rate vs USD.
//    Endpoint: https://api.metalpriceapi.com/v1/latest?api_key=...&base=USD&currencies=XAU
//    Response: { rates: { XAU: 0.000303 } }  → invert to get USD/oz
//    NOTE: Sign up free at metalpriceapi.com and set METALPRICE_API_KEY in .env
//
//  API 3: Yahoo Finance GC=F — completely free, no key, real-time futures
//    Gold futures price, very close to spot. Good reliable fallback.
//    Endpoint: https://query1.finance.yahoo.com/v8/finance/chart/GC=F
//
//  API 4: Fawaz CDN — free CDN mirror of exchange rates, daily updated
//    Metals included as currency codes (XAU).
//    Endpoint: https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/xau.json
//    Response: { xau: { usd: 0.000303 } }  → invert

export const fetchGoldPriceUSD = async () => {
  const cacheKey = 'gold_usd';
  const { fresh, stale } = fromCache(cacheKey);
  if (fresh) return fresh;

  const value = await tryAPIs('Gold USD/oz', [
    {
      // ✅ BEST FREE: GoldPrice.org — Pakistan/Asian market, no key needed
      name: 'GoldPrice.org',
      fn: async () => {
        const r = await http.get('https://data-asg.goldprice.org/dbXRates/USD', {
          headers: {
            // Required — GoldPrice.org blocks requests without a browser-like UA
            'User-Agent': 'Mozilla/5.0 (compatible; GoldShopPK/1.0)',
          },
        });
        // items[0].xauPrice is USD per troy oz
        return r.data?.items?.[0]?.xauPrice;
      },
    },
    {
      // ✅ FREE TIER: MetalpriceAPI — 100 free req/mo, sign up once
      name: 'MetalpriceAPI.com',
      fn: async () => {
        if (!process.env.METALPRICE_API_KEY) throw new Error('METALPRICE_API_KEY not set');
        const r = await http.get('https://api.metalpriceapi.com/v1/latest', {
          params: {
            api_key: process.env.METALPRICE_API_KEY,
            base: 'USD',
            currencies: 'XAU',
          },
        });
        const xau = r.data?.rates?.XAU;
        // XAU rate is oz per USD, invert → USD per oz
        return xau ? 1 / xau : null;
      },
    },
    {
      // ✅ FREE: Yahoo Finance — gold futures GC=F, real-time, no key
      name: 'Yahoo Finance GC=F',
      fn: async () => {
        const r = await http.get(
          'https://query1.finance.yahoo.com/v8/finance/chart/GC=F'
        );
        return r.data?.chart?.result?.[0]?.meta?.regularMarketPrice;
      },
    },
    {
      // ✅ FREE CDN: Fawaz — daily updated, zero rate limit, no key
      name: 'Fawaz CDN (daily)',
      fn: async () => {
        const r = await http.get(
          'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/xau.json'
        );
        const xauPerUSD = r.data?.xau?.usd;
        // xau.usd = oz per USD → invert → USD per oz
        return xauPerUSD ? 1 / xauPerUSD : null;
      },
    },
  ]);

  return toCache(cacheKey, value);
};

// ─── Silver price (USD/troy oz) ───────────────────────────────────────────────
//
//  Same 4-API fallback chain, but for XAG (silver).
//  GoldPrice.org returns xagPrice in the same items[0] object.

export const fetchSilverPriceUSD = async () => {
  const cacheKey = 'silver_usd';
  const { fresh, stale } = fromCache(cacheKey);
  if (fresh) return fresh;

  const value = await tryAPIs('Silver USD/oz', [
    {
      name: 'GoldPrice.org',
      fn: async () => {
        const r = await http.get('https://data-asg.goldprice.org/dbXRates/USD', {
          headers: { 'User-Agent': 'Mozilla/5.0 (compatible; GoldShopPK/1.0)' },
        });
        return r.data?.items?.[0]?.xagPrice;
      },
    },
    {
      name: 'MetalpriceAPI.com',
      fn: async () => {
        if (!process.env.METALPRICE_API_KEY) throw new Error('METALPRICE_API_KEY not set');
        const r = await http.get('https://api.metalpriceapi.com/v1/latest', {
          params: {
            api_key: process.env.METALPRICE_API_KEY,
            base: 'USD',
            currencies: 'XAG',
          },
        });
        const xag = r.data?.rates?.XAG;
        return xag ? 1 / xag : null;
      },
    },
    {
      name: 'Yahoo Finance SI=F',
      fn: async () => {
        const r = await http.get(
          'https://query1.finance.yahoo.com/v8/finance/chart/SI=F'
        );
        return r.data?.chart?.result?.[0]?.meta?.regularMarketPrice;
      },
    },
    {
      name: 'Fawaz CDN (daily)',
      fn: async () => {
        const r = await http.get(
          'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/xag.json'
        );
        const xagPerUSD = r.data?.xag?.usd;
        return xagPerUSD ? 1 / xagPerUSD : null;
      },
    },
  ]);

  return toCache(cacheKey, value);
};

// ─── PKR exchange rates ───────────────────────────────────────────────────────
//
//  API 1: ExchangeRate-API v4 — completely free, no key, 1500 req/month
//    Endpoint: https://api.exchangerate-api.com/v4/latest/USD
//    Response: { rates: { PKR: 278.5, ... } }
//
//  API 2: Fawaz CDN — free CDN, updated daily, no key
//    Endpoint: https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json
//    Response: { usd: { pkr: 278.5, ... } }
//
//  API 3: Open Exchange Rates — free tier with signup (set OPENEXCHANGE_APP_ID in .env)
//    Endpoint: https://openexchangerates.org/api/latest.json?app_id=...

async function fetchPKRRate(foreignCode) {
  const cacheKey = `fx_${foreignCode}_PKR`;
  const { fresh, stale } = fromCache(cacheKey);
  if (fresh) return fresh;

  const code = foreignCode.toLowerCase();

  const value = await tryAPIs(`${foreignCode}/PKR`, [
    {
      // ✅ BEST FREE: ExchangeRate-API v4 — no key, 1500 free req/mo
      name: 'ExchangeRate-API v4',
      fn: async () => {
        const r = await http.get(
          `https://api.exchangerate-api.com/v4/latest/${foreignCode}`
        );
        return r.data?.rates?.PKR;
      },
    },
    {
      // ✅ FREE CDN: Fawaz — daily, zero limit, no key
      name: 'Fawaz CDN (daily)',
      fn: async () => {
        const r = await http.get(
          `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/${code}.json`
        );
        return r.data?.[code]?.pkr;
      },
    },
    {
      // ✅ FREE TIER: Open Exchange Rates (needs free signup key)
      name: 'Open Exchange Rates',
      fn: async () => {
        if (!process.env.OPENEXCHANGE_APP_ID)
          throw new Error('OPENEXCHANGE_APP_ID not set');
        const r = await http.get(
          'https://openexchangerates.org/api/latest.json',
          {
            params: {
              app_id: process.env.OPENEXCHANGE_APP_ID,
              symbols: `PKR,${foreignCode}`,
            },
          }
        );
        const pkrPerUSD     = r.data?.rates?.PKR;
        const foreignPerUSD = r.data?.rates?.[foreignCode];
        if (!pkrPerUSD || !foreignPerUSD) return null;
        return pkrPerUSD / foreignPerUSD;
      },
    },
  ]);

  return toCache(cacheKey, value);
}

export const fetchDollarRatePKR = () => fetchPKRRate('USD');
export const fetchRiyalRatePKR  = () => fetchPKRRate('SAR');
export const fetchDirhamRatePKR = () => fetchPKRRate('AED');
export const fetchEurRatePKR    = () => fetchPKRRate('EUR');
export const fetchGBPRatePKR    = () => fetchPKRRate('GBP');

// ─── fetchAllPrices — main entry point ───────────────────────────────────────
// Single shared cache + stampede protection + stale-while-revalidate.
// Every caller (SA dashboard, Admin, 100 shops) gets IDENTICAL snapshots.

let inflightFetch = null;

export const fetchAllPrices = async () => {
  const cacheKey = 'all_prices';

  if (circuitBreaker.isOpen()) {
    const { fresh, stale } = fromCache(cacheKey);
    if (stale) {
      console.warn('🟡 Circuit open — serving stale prices');
      return stale;
    }
    throw new Error('Price feed unavailable. Please try again in a moment.');
  }

  const { fresh, stale } = fromCache(cacheKey);

  // Return fresh cache immediately — most common path
  if (fresh) return fresh;

  // Stale-while-revalidate — serve instantly, refresh in background
  if (stale) {
    if (!inflightFetch) {
      inflightFetch = _doFetch(cacheKey).finally(() => { inflightFetch = null; });
    }
    console.log('🟡 Serving stale prices while refreshing in background');
    return stale;
  }

  // Cold start — must wait
  if (!inflightFetch) {
    inflightFetch = _doFetch(cacheKey).finally(() => { inflightFetch = null; });
  }
  return inflightFetch;
};

async function _doFetch(cacheKey) {
  try {
    console.log('🔄 Fetching all live prices…');

    const [goldUSD, silverUSD, dollarPKR, sarPKR, aedPKR, eurPKR, gbpPKR] =
      await Promise.all([
        fetchGoldPriceUSD(),
        fetchSilverPriceUSD(),
        fetchDollarRatePKR(),
        fetchRiyalRatePKR(),
        fetchDirhamRatePKR(),
        fetchEurRatePKR(),
        fetchGBPRatePKR(),
      ]);

    const goldPerTolaPKR     = calculatePricePerTola(goldUSD, dollarPKR);
    const silverPerTolaPKR   = calculatePricePerTola(silverUSD, dollarPKR);
    // 23.85 karat (typical Pakistani bazaar gold)
    const gold2385PerTolaPKR = Math.round((goldPerTolaPKR * (23.85 / 24)) * 100) / 100;

    const result = {
      gold: {
        priceUSD:            goldUSD,
        pricePerTolaPKR:     goldPerTolaPKR,
        price2385PerTolaPKR: gold2385PerTolaPKR,
      },
      silver: {
        priceUSD:        silverUSD,
        pricePerTolaPKR: silverPerTolaPKR,
      },
      currencies: {
        USD: { rate: dollarPKR, name: 'US Dollar',     symbol: '$',   code: 'USD' },
        SAR: { rate: sarPKR,    name: 'Saudi Riyal',   symbol: '﷼',   code: 'SAR' },
        AED: { rate: aedPKR,    name: 'UAE Dirham',    symbol: 'د.إ', code: 'AED' },
        EUR: { rate: eurPKR,    name: 'Euro',          symbol: '€',   code: 'EUR' },
        GBP: { rate: gbpPKR,    name: 'British Pound', symbol: '£',   code: 'GBP' },
      },
      timestamp: new Date(),
    };

    circuitBreaker.recordSuccess();
    console.log('✅ All prices fetched and cached successfully');
    return toCache(cacheKey, result);

  } catch (err) {
    circuitBreaker.recordFailure();
    console.error('❌ fetchAllPrices failed:', err.message);
    throw err;
  }
}

// ─── Live polling (call once at server startup) ───────────────────────────────
//
// Kicks off a background loop that refreshes prices every 30 seconds.
// This means your cache is ALWAYS warm — 100 simultaneous shop requests
// all get instant responses from memory, never hitting the APIs directly.
//
// Usage in your server entry point (e.g. index.js / app.js):
//
//   import { startLivePolling } from './utils/goldPriceCalculator.js';
//   startLivePolling();
//
// The polling runs independently of user requests. If a user requests
// prices between polls, they get the cached value (max 30 sec old).

let pollingTimer = null;

export function startLivePolling() {
  if (pollingTimer) {
    console.warn('⚠️  Live polling already running — skipping duplicate start');
    return;
  }

  console.log(`🟢 Live price polling started (every ${LIVE_POLL_MS / 1000}s)`);

  // Warm the cache immediately on startup
  fetchAllPrices().catch(err =>
    console.error('❌ Initial price fetch failed:', err.message)
  );

  pollingTimer = setInterval(async () => {
    try {
      await _doFetch('all_prices');
      console.log(`🔁 Live poll complete — next in ${LIVE_POLL_MS / 1000}s`);
    } catch (err) {
      console.error('❌ Live poll failed:', err.message);
      // Circuit breaker already records the failure inside _doFetch
    }
  }, LIVE_POLL_MS);

  // Allow Node.js to exit cleanly even if polling is active
  if (pollingTimer.unref) pollingTimer.unref();
}

export function stopLivePolling() {
  if (pollingTimer) {
    clearInterval(pollingTimer);
    pollingTimer = null;
    console.log('🔴 Live price polling stopped');
  }
}