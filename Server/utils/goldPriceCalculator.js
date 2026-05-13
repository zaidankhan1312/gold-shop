// ============================================================
// utils/goldPriceCalculator.js
// ============================================================
// PRODUCTION RULES:
//  1. Never return a hardcoded price — throw so the caller shows an error.
//  2. Always log which API succeeded so you can monitor health.
//  3. Single shared cache — all callers get identical snapshots.
//  4. Cache stampede protection — parallel requests share one inflight fetch.
//  5. Stale-while-revalidate — serve stale data while refreshing in background.
//  6. Circuit breaker — if APIs fail repeatedly, fail fast for 1 min.
// ============================================================

import axios from 'axios';

// ─── Constants ────────────────────────────────────────────────────────────────

export const TOLA_IN_GRAMS    = 11.6638;
export const TROY_OZ_IN_GRAMS = 31.1035;
export const TOLA_DIVISOR     = TROY_OZ_IN_GRAMS / TOLA_IN_GRAMS;

// ─── Cache config ─────────────────────────────────────────────────────────────

const CACHE_TTL_MS       = 5 * 60 * 1000;  // 5 min — fresh window
const STALE_TTL_MS       = 10 * 60 * 1000; // 10 min — serve stale while revalidating
const CIRCUIT_OPEN_MS    = 60 * 1000;       // 1 min — circuit breaker cooldown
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
  failures:    0,
  openedAt:    null,
  isOpen() {
    if (!this.openedAt) return false;
    if (Date.now() - this.openedAt > CIRCUIT_OPEN_MS) {
      // Half-open: allow one retry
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
      console.error(`🔴 Circuit breaker OPEN — too many failures (${this.failures}). Cooling down for 1 min.`);
    }
  },
};

// ─── HTTP client ──────────────────────────────────────────────────────────────

const http = axios.create({ timeout: 10_000 });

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
      errors.push(`${name}: returned invalid value (${value})`);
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

// ─── Gold ─────────────────────────────────────────────────────────────────────

export const fetchGoldPriceUSD = async () => {
  const cacheKey = 'gold_usd';
  const { fresh, stale } = fromCache(cacheKey);
  if (fresh) return fresh;

  const value = await tryAPIs('Gold USD/oz', [
    {
      name: 'GoldAPI.io',
      fn: async () => {
        if (!process.env.GOLDAPI_KEY) throw new Error('GOLDAPI_KEY not set');
        const r = await http.get('https://www.goldapi.io/api/XAU/USD', {
          headers: {
            'x-access-token': process.env.GOLDAPI_KEY,
            'Content-Type': 'application/json',
          },
        });
        return r.data?.price;
      },
    },
    {
      name: 'Metals-API',
      fn: async () => {
        if (!process.env.METALS_API_KEY) throw new Error('METALS_API_KEY not set');
        const r = await http.get('https://metals-api.com/api/latest', {
          params: {
            access_key: process.env.METALS_API_KEY,
            base: 'USD',
            symbols: 'XAU',
          },
        });
        const xau = r.data?.rates?.XAU;
        return xau ? 1 / xau : null;
      },
    },
    {
      name: 'Yahoo Finance GC=F (last resort)',
      fn: async () => {
        console.warn('⚠️  Using Yahoo Finance GC=F — add a proper API key!');
        const r = await http.get(
          'https://query1.finance.yahoo.com/v8/finance/chart/GC=F'
        );
        return r.data?.chart?.result?.[0]?.meta?.regularMarketPrice;
      },
    },
  ]);

  return toCache(cacheKey, value);
};

// ─── Silver ───────────────────────────────────────────────────────────────────

export const fetchSilverPriceUSD = async () => {
  const cacheKey = 'silver_usd';
  const { fresh, stale } = fromCache(cacheKey);
  if (fresh) return fresh;

  const value = await tryAPIs('Silver USD/oz', [
    {
      name: 'GoldAPI.io',
      fn: async () => {
        if (!process.env.GOLDAPI_KEY) throw new Error('GOLDAPI_KEY not set');
        const r = await http.get('https://www.goldapi.io/api/XAG/USD', {
          headers: {
            'x-access-token': process.env.GOLDAPI_KEY,
            'Content-Type': 'application/json',
          },
        });
        return r.data?.price;
      },
    },
    {
      name: 'Metals-API',
      fn: async () => {
        if (!process.env.METALS_API_KEY) throw new Error('METALS_API_KEY not set');
        const r = await http.get('https://metals-api.com/api/latest', {
          params: {
            access_key: process.env.METALS_API_KEY,
            base: 'USD',
            symbols: 'XAG',
          },
        });
        const xag = r.data?.rates?.XAG;
        return xag ? 1 / xag : null;
      },
    },
    {
      name: 'Yahoo Finance SI=F (last resort)',
      fn: async () => {
        console.warn('⚠️  Using Yahoo Finance SI=F — add a proper API key!');
        const r = await http.get(
          'https://query1.finance.yahoo.com/v8/finance/chart/SI=F'
        );
        return r.data?.chart?.result?.[0]?.meta?.regularMarketPrice;
      },
    },
  ]);

  return toCache(cacheKey, value);
};

// ─── Currency rates ───────────────────────────────────────────────────────────

async function fetchPKRRate(foreignCode) {
  const cacheKey = `fx_${foreignCode}_PKR`;
  const { fresh, stale } = fromCache(cacheKey);
  if (fresh) return fresh;

  const value = await tryAPIs(`${foreignCode}/PKR`, [
    {
      name: 'ExchangeRate-API v4',
      fn: async () => {
        const r = await http.get(
          `https://api.exchangerate-api.com/v4/latest/${foreignCode}`
        );
        return r.data?.rates?.PKR;
      },
    },
    {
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

export const fetchDollarRatePKR = () => fetchPKRRate('USD');
export const fetchRiyalRatePKR  = () => fetchPKRRate('SAR');
export const fetchDirhamRatePKR = () => fetchPKRRate('AED');
export const fetchEurRatePKR    = () => fetchPKRRate('EUR');
export const fetchGBPRatePKR    = () => fetchPKRRate('GBP');

// ─── Fetch everything at once ─────────────────────────────────────────────────
// Single shared cache + stampede protection + stale-while-revalidate
// Every caller (SA dashboard, Admin dashboard, 100 shops) gets the SAME snapshot.

let inflightFetch = null;

export const fetchAllPrices = async () => {
  const cacheKey = 'all_prices';

  // Circuit breaker — fail fast if APIs are consistently down
  if (circuitBreaker.isOpen()) {
    const { fresh, stale } = fromCache(cacheKey);
    if (stale) {
      console.warn('🟡 Circuit open — serving stale prices');
      return stale;
    }
    throw new Error('Price feed unavailable. Please try again in a moment.');
  }

  const { fresh, stale } = fromCache(cacheKey);

  // Return fresh cache immediately — most common path for 100 shops
  if (fresh) return fresh;

  // Stale-while-revalidate — serve stale instantly, refresh in background
  if (stale) {
    if (!inflightFetch) {
      inflightFetch = _doFetch(cacheKey).finally(() => {
        inflightFetch = null;
      });
    }
    console.log('🟡 Serving stale prices while refreshing in background');
    return stale;
  }

  // No cache at all — must wait for fresh data (cold start or after stale expired)
  if (!inflightFetch) {
    inflightFetch = _doFetch(cacheKey).finally(() => {
      inflightFetch = null;
    });
  }

  // All parallel callers share the same promise — no stampede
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
    const gold2385PerTolaPKR =
      Math.round((goldPerTolaPKR * (23.85 / 24)) * 100) / 100;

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