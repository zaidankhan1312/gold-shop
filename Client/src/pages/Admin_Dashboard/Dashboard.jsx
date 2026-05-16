// frontend/src/pages/Admin_Dashboard/Dashboard.jsx
import { useState, useEffect, useCallback } from 'react';
import * as adminAPI from '../../services/adminApi';

// ─── Helpers ──────────────────────────────────────────────
const fmt = (n, digits = 0) =>
  n != null && !isNaN(Number(n))
    ? Number(n).toLocaleString('en-PK', { minimumFractionDigits: digits, maximumFractionDigits: digits })
    : '—';

const fmtUSD = (n) =>
  n != null ? `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '—';

const CURRENCY_META = {
  USD: { flag: '🇺🇸', symbol: '$',   name: 'US Dollar'     },
  SAR: { flag: '🇸🇦', symbol: '﷼',   name: 'Saudi Riyal'   },
  AED: { flag: '🇦🇪', symbol: 'د.إ', name: 'UAE Dirham'    },
  EUR: { flag: '🇪🇺', symbol: '€',   name: 'Euro'          },
  GBP: { flag: '🇬🇧', symbol: '£',   name: 'British Pound' },
};

// ─── Spinner ──────────────────────────────────────────────
function Spinner() {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="relative w-12 h-12">
        <div className="absolute inset-0 rounded-full border-2 border-amber-100" />
        <div className="absolute inset-0 rounded-full border-2 border-t-amber-500 animate-spin" />
      </div>
    </div>
  );
}

// ─── Animated number ──────────────────────────────────────
function AnimNum({ value }) {
  const [display, setDisplay] = useState('—');
  useEffect(() => {
    if (value == null || isNaN(Number(value))) { setDisplay('—'); return; }
    const target = Number(value);
    const steps  = 36;
    const stepTime = 800 / steps;
    let cur = 0;
    const inc = target / steps;
    const t = setInterval(() => {
      cur = Math.min(cur + inc, target);
      setDisplay(Math.round(cur).toLocaleString('en-PK'));
      if (cur >= target) clearInterval(t);
    }, stepTime);
    return () => clearInterval(t);
  }, [value]);
  return <span>{display}</span>;
}

// ─── Stat card ────────────────────────────────────────────
function StatCard({ label, value, sub, color, icon }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-shadow">
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${color}`}>{icon}</div>
      <p className="text-2xl font-black text-gray-900">{value}</p>
      <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mt-1">{label}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  );
}

// ─── Price hero card ──────────────────────────────────────
function PriceCard({ label, myPrice, basePrice, diff, usdOz, from, to, border, iconColor, badge, badgeColor, delay = 0 }) {
  const hasDiff = diff != null && diff !== 0;
  return (
    <div className="relative rounded-3xl overflow-hidden shadow-md hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
      style={{ animationDelay: `${delay}ms` }}>
      <div className={`absolute inset-0 bg-linear-to-br ${from} ${to}`} />
      <div className={`absolute inset-0 rounded-3xl border ${border}`} />
      <div className="relative p-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-gray-500">{label}</p>
            <div className="flex items-center gap-2 mt-0.5">
              {badge && (
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${badgeColor}`}>
                  <span className="w-1.5 h-1.5 rounded-full bg-current inline-block" />
                  {badge}
                </span>
              )}
              {usdOz != null && <p className="text-xs text-gray-400">{fmtUSD(usdOz)}/oz</p>}
            </div>
          </div>
          <div className={`w-9 h-9 rounded-xl bg-white/60 backdrop-blur flex items-center justify-center ${iconColor}`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="w-5 h-5">
              <circle cx="12" cy="12" r="9" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 7v10M9.5 9.5 12 7l2.5 2.5M9.5 14.5 12 17l2.5-2.5" />
            </svg>
          </div>
        </div>
        <p className="text-xs text-gray-500 font-medium mb-1">
          {badge === 'Buy' ? 'Your buy price' : 'Your shop price'}
        </p>
        <p className="text-3xl font-black text-gray-900 leading-none">
          PKR <AnimNum value={myPrice} />
        </p>
        <p className="text-xs text-gray-400 mt-1">per tola</p>
        <div className="pt-4 mt-4 border-t border-black/5 flex items-center justify-between flex-wrap gap-2">
          <div>
            <p className="text-xs text-gray-400">Live base</p>
            <p className="text-sm font-bold text-gray-700">PKR {fmt(basePrice)}</p>
          </div>
          {hasDiff ? (
            <span className={`text-xs font-bold px-2.5 py-1.5 rounded-xl ${diff > 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-600'}`}>
              {diff > 0 ? '+' : ''}PKR {fmt(diff)}
            </span>
          ) : (
            <span className="text-xs text-gray-400 bg-gray-100 px-2.5 py-1.5 rounded-xl">No diff</span>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Silver price card ────────────────────────────────────
function SilverCard({ label, myPrice, basePrice, diff, usdOz, from, to, border, badge, badgeColor, delay = 0 }) {
  const hasDiff = diff != null && diff !== 0;
  return (
    <div className="relative rounded-3xl overflow-hidden shadow-md hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
      style={{ animationDelay: `${delay}ms` }}>
      <div className={`absolute inset-0 bg-linear-to-br ${from} ${to}`} />
      <div className={`absolute inset-0 rounded-3xl border ${border}`} />
      <div className="relative p-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-gray-500">{label}</p>
            <div className="flex items-center gap-2 mt-0.5">
              {badge && (
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${badgeColor}`}>
                  <span className="w-1.5 h-1.5 rounded-full bg-current inline-block" />
                  {badge}
                </span>
              )}
              {usdOz != null && <p className="text-xs text-gray-400">{fmtUSD(usdOz)}/oz</p>}
            </div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-white/60 backdrop-blur flex items-center justify-center text-slate-500">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="w-5 h-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0-8 4m8-4v10l-8 4m0-10L4 7m8 10V7" />
            </svg>
          </div>
        </div>
        <p className="text-xs text-gray-500 font-medium mb-1">
          {badge === 'Buy' ? 'Your buy price' : 'Your shop price'}
        </p>
        <p className="text-3xl font-black text-gray-900 leading-none">
          PKR <AnimNum value={myPrice} />
        </p>
        <p className="text-xs text-gray-400 mt-1">per tola</p>
        <div className="pt-4 mt-4 border-t border-black/5 flex items-center justify-between flex-wrap gap-2">
          <div>
            <p className="text-xs text-gray-400">Live base</p>
            <p className="text-sm font-bold text-gray-700">PKR {fmt(basePrice)}</p>
          </div>
          {hasDiff ? (
            <span className={`text-xs font-bold px-2.5 py-1.5 rounded-xl ${diff > 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-600'}`}>
              {diff > 0 ? '+' : ''}PKR {fmt(diff)}
            </span>
          ) : (
            <span className="text-xs text-gray-400 bg-gray-100 px-2.5 py-1.5 rounded-xl">No diff</span>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────
export default function AdminDashboard() {
  const [data, setData]         = useState(null);
  const [loading, setLoading]   = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError]       = useState('');

  const fetchDashboard = useCallback(async (isRefresh = false) => {
    setError('');
    isRefresh ? setRefreshing(true) : setLoading(true);
    try {
      const res = await adminAPI.getDashboard();
      setData(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load dashboard.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchDashboard(); }, [fetchDashboard]);

  if (loading) return <Spinner />;

  if (error)
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center">
        <div className="w-14 h-14 rounded-2xl bg-red-50 flex items-center justify-center text-red-400 text-2xl">!</div>
        <p className="text-xl font-bold text-gray-900">Dashboard unavailable</p>
        <p className="text-sm text-gray-500">{error}</p>
        <button onClick={() => fetchDashboard()} className="px-6 py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm rounded-xl transition">
          Try Again
        </button>
      </div>
    );

  if (!data) return null;

  const { livePrices, stats, shopInfo } = data;
  const gold       = livePrices?.gold;
  const silver     = livePrices?.silver;
  const currencies = livePrices?.currencies ?? {};

  const lastUpdated = livePrices?.lastUpdated
    ? new Date(livePrices.lastUpdated).toLocaleString('en-PK', { dateStyle: 'medium', timeStyle: 'short' })
    : null;

  return (
    <div className="space-y-7 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900">{shopInfo?.shopName || 'Dashboard'}</h1>
          <p className="text-sm text-gray-500 mt-0.5">Live market overview · Your sell & buy prices</p>
        </div>
        <div className="flex items-center gap-3">
          {lastUpdated && (
            <p className="text-xs text-gray-400 hidden md:block">
              Updated: <span className="font-semibold text-gray-600">{lastUpdated}</span>
            </p>
          )}
          <button
            onClick={() => fetchDashboard(true)}
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-sm font-semibold text-gray-700 shadow-sm transition disabled:opacity-50"
          >
            <svg className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            {refreshing ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Pending Orders"    value={stats?.pendingOrders ?? 0}   sub="Awaiting approval" color="bg-yellow-50 text-yellow-600"  icon={<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" /></svg>} />
        <StatCard label="Pending Customers" value={stats?.pendingCustomers ?? 0} sub="Need approval"     color="bg-blue-50 text-blue-600"     icon={<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>} />
        <StatCard label="Total Customers"   value={stats?.totalCustomers ?? 0}  sub="Approved"          color="bg-emerald-50 text-emerald-600" icon={<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>} />
        <StatCard label="Total Orders"      value={stats?.totalOrders ?? 0}     sub="All time"          color="bg-purple-50 text-purple-600"  icon={<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>} />
      </div>

      {/* ── SELL Price Cards ── */}
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-gray-400 mb-2 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />
          Sell Prices — Customer Buys from Your Shop
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
          <PriceCard
            label="Gold 24 Karat"   myPrice={gold?.myPrice_24k}   basePrice={gold?.basePricePerTola_24k}   diff={gold?.diff_24k}
            usdOz={gold?.priceUSD}  from="from-amber-50"  to="to-yellow-100"  border="border-yellow-200"  iconColor="text-yellow-600"
            badge="Sell" badgeColor="bg-amber-100/80 text-amber-700" delay={0}
          />
          <PriceCard
            label="Gold 23.85 Karat" myPrice={gold?.myPrice_2385k}  basePrice={gold?.basePricePerTola_2385k}  diff={gold?.diff_2385k}
            usdOz={gold?.priceUSD != null ? gold.priceUSD * (23.85 / 24) : null}
            from="from-orange-50" to="to-amber-100"  border="border-amber-200"  iconColor="text-amber-600"
            badge="Sell" badgeColor="bg-amber-100/80 text-amber-700" delay={80}
          />
          <SilverCard
            label="Silver 999"   myPrice={silver?.myPrice}   basePrice={silver?.basePricePerTola}   diff={silver?.diff_silver}
            usdOz={silver?.priceUSD}  from="from-slate-50"  to="to-gray-100"  border="border-slate-200"
            badge="Sell" badgeColor="bg-slate-100 text-slate-600" delay={160}
          />
        </div>
      </div>

      {/* ── BUY Price Cards ── */}
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-gray-400 mb-2 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-blue-400 inline-block" />
          Buy Prices — Customer Sells to Your Shop
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
          <PriceCard
            label="Gold 24 Karat"   myPrice={gold?.myBuyPrice_24k}   basePrice={gold?.basePricePerTola_24k}   diff={gold?.buy_diff_24k}
            usdOz={gold?.priceUSD}  from="from-blue-50"  to="to-sky-100"  border="border-blue-200"  iconColor="text-blue-600"
            badge="Buy" badgeColor="bg-blue-100/80 text-blue-700" delay={0}
          />
          <PriceCard
            label="Gold 23.85 Karat" myPrice={gold?.myBuyPrice_2385k}  basePrice={gold?.basePricePerTola_2385k}  diff={gold?.buy_diff_2385k}
            usdOz={gold?.priceUSD != null ? gold.priceUSD * (23.85 / 24) : null}
            from="from-sky-50" to="to-blue-100"  border="border-sky-200"  iconColor="text-sky-600"
            badge="Buy" badgeColor="bg-blue-100/80 text-blue-700" delay={80}
          />
          <SilverCard
            label="Silver 999"   myPrice={silver?.myBuyPrice}   basePrice={silver?.basePricePerTola}   diff={silver?.buy_diff_silver}
            usdOz={silver?.priceUSD}  from="from-cyan-50"  to="to-blue-50"  border="border-cyan-200"
            badge="Buy" badgeColor="bg-blue-100/80 text-blue-700" delay={160}
          />
        </div>
      </div>

      {/* ── Currency rates + Shop info ── */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Currency sell rates */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-50">
            <h3 className="text-sm font-bold text-gray-900">Currency Sell Rates</h3>
            <p className="text-xs text-gray-400">Rates customers pay to buy currency</p>
          </div>
          <div className="divide-y divide-gray-50">
            {Object.entries(currencies).map(([code, info]) => {
              const meta        = CURRENCY_META[code];
              const sellRate    = info?.adjustedRate ?? info?.rate ?? null;
              const sellDiff    = (info?.adminDiff || 0) + (info?.saDiff || 0);
              const goldInCurr  = gold?.myPrice_24k != null && sellRate ? gold.myPrice_24k / sellRate : null;
              return (
                <div key={code} className="flex items-center justify-between px-5 py-3.5 hover:bg-amber-50/30 transition-colors">
                  <div className="flex items-center gap-3">
                    <span className="text-xl">{meta?.flag ?? '🌐'}</span>
                    <div>
                      <p className="text-sm font-bold text-gray-900">{code}</p>
                      <p className="text-xs text-gray-400">{meta?.name}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-gray-900 font-mono">PKR {sellRate != null ? fmt(sellRate, 2) : '—'}</p>
                    <div className="flex items-center justify-end gap-1.5 mt-0.5">
                      {goldInCurr != null && <p className="text-xs text-gray-400">Gold: {meta?.symbol}{fmt(goldInCurr, 2)}/tola</p>}
                      {sellDiff !== 0 && (
                        <span className={`text-xs font-bold ${sellDiff > 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                          ({sellDiff > 0 ? '+' : ''}{fmt(sellDiff, 2)})
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Currency buy rates */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-50">
            <h3 className="text-sm font-bold text-gray-900">Currency Buy Rates</h3>
            <p className="text-xs text-gray-400">Rates shop pays when customers sell currency</p>
          </div>
          <div className="divide-y divide-gray-50">
            {Object.entries(currencies).map(([code, info]) => {
              const meta       = CURRENCY_META[code];
              const buyRate    = info?.buyRate ?? null;
              const buyDiff    = (info?.adminBuyDiff || 0) + (info?.saBuyDiff || 0);
              const goldInCurr = gold?.myBuyPrice_24k != null && buyRate ? gold.myBuyPrice_24k / buyRate : null;
              return (
                <div key={code} className="flex items-center justify-between px-5 py-3.5 hover:bg-blue-50/30 transition-colors">
                  <div className="flex items-center gap-3">
                    <span className="text-xl">{meta?.flag ?? '🌐'}</span>
                    <div>
                      <p className="text-sm font-bold text-gray-900">{code}</p>
                      <p className="text-xs text-gray-400">{meta?.name}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-gray-900 font-mono">{buyRate != null ? `PKR ${fmt(buyRate, 2)}` : '—'}</p>
                    <div className="flex items-center justify-end gap-1.5 mt-0.5">
                      {goldInCurr != null && <p className="text-xs text-gray-400">Gold: {meta?.symbol}{fmt(goldInCurr, 2)}/tola</p>}
                      {buyDiff !== 0 && (
                        <span className={`text-xs font-bold ${buyDiff < 0 ? 'text-red-500' : 'text-emerald-600'}`}>
                          ({buyDiff > 0 ? '+' : ''}{fmt(buyDiff, 2)})
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Shop info card */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-50">
          <h3 className="text-sm font-bold text-gray-900">Shop Information</h3>
        </div>
        <div className="p-5 space-y-4">
          <div className="flex items-center gap-4">
            {shopInfo?.shopLogo ? (
              <img src={shopInfo.shopLogo} alt={shopInfo.shopName} className="w-16 h-16 rounded-xl object-cover border border-gray-100" />
            ) : (
              <div className="w-16 h-16 rounded-xl bg-linear-to-br from-amber-100 to-yellow-200 flex items-center justify-center">
                <span className="text-amber-700 font-black text-2xl">{shopInfo?.shopName?.charAt(0)?.toUpperCase() ?? 'S'}</span>
              </div>
            )}
            <div>
              <p className="text-lg font-bold text-gray-900">{shopInfo?.shopName}</p>
              {shopInfo?.phoneNumber    && <p className="text-sm text-gray-500">📞 {shopInfo.phoneNumber}</p>}
              {shopInfo?.whatsappNumber && <p className="text-sm text-green-600">💬 {shopInfo.whatsappNumber}</p>}
              {shopInfo?.address        && <p className="text-xs text-gray-400">📍 {shopInfo.address}</p>}
            </div>
          </div>

          {/* Markup summary */}
          <div className="pt-4 border-t border-gray-100">
            <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Price Markups Summary</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Sell side */}
              <div className="bg-amber-50 rounded-xl p-3 border border-amber-100">
                <p className="text-xs font-bold text-amber-700 uppercase tracking-widest mb-2 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 inline-block" /> Sell Markups
                </p>
                {[
                  { label: 'Gold 24K',    val: gold?.diff_24k },
                  { label: 'Gold 23.85K', val: gold?.diff_2385k },
                  { label: 'Silver 999',  val: silver?.diff_silver },
                ].map(({ label, val }) => (
                  <div key={label} className="flex justify-between text-xs py-0.5">
                    <span className="text-gray-500">{label}</span>
                    <span className={`font-semibold ${(val ?? 0) > 0 ? 'text-emerald-600' : (val ?? 0) < 0 ? 'text-red-500' : 'text-gray-400'}`}>
                      {(val ?? 0) > 0 ? '+' : ''}{fmt(val ?? 0)} PKR
                    </span>
                  </div>
                ))}
              </div>
              {/* Buy side */}
              <div className="bg-blue-50 rounded-xl p-3 border border-blue-100">
                <p className="text-xs font-bold text-blue-700 uppercase tracking-widest mb-2 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-400 inline-block" /> Buy Differences
                </p>
                {[
                  { label: 'Gold 24K',    val: gold?.buy_diff_24k },
                  { label: 'Gold 23.85K', val: gold?.buy_diff_2385k },
                  { label: 'Silver 999',  val: silver?.buy_diff_silver },
                ].map(({ label, val }) => (
                  <div key={label} className="flex justify-between text-xs py-0.5">
                    <span className="text-gray-500">{label}</span>
                    <span className={`font-semibold ${(val ?? 0) < 0 ? 'text-red-500' : (val ?? 0) > 0 ? 'text-emerald-600' : 'text-gray-400'}`}>
                      {(val ?? 0) > 0 ? '+' : ''}{fmt(val ?? 0)} PKR
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Gold in all currencies — sell */}
      {gold?.myPrice_24k != null && Object.keys(currencies).length > 0 && (
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-gray-400 mb-3">Gold 24K in All Currencies — Sell Rate (per tola)</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {Object.entries(currencies).map(([code, info]) => {
              const meta   = CURRENCY_META[code];
              const rate   = info?.adjustedRate ?? info?.rate ?? null;
              const inFX   = rate && gold.myPrice_24k ? gold.myPrice_24k / rate : null;
              return (
                <div key={code} className="bg-white border border-amber-100 rounded-2xl p-4 text-center shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all">
                  <p className="text-2xl leading-none mb-2">{meta?.flag ?? '🌐'}</p>
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">{code}</p>
                  <p className="text-base font-black text-gray-900 mt-1.5">{meta?.symbol}{inFX != null ? fmt(inFX, 2) : '—'}</p>
                  <p className="text-xs text-gray-400 mt-0.5">per tola</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Gold in all currencies — buy */}
      {gold?.myBuyPrice_24k != null && Object.keys(currencies).length > 0 && (
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-gray-400 mb-3">Gold 24K in All Currencies — Buy Rate (per tola)</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {Object.entries(currencies).map(([code, info]) => {
              const meta   = CURRENCY_META[code];
              const rate   = info?.buyRate ?? null;
              const inFX   = rate && gold.myBuyPrice_24k ? gold.myBuyPrice_24k / rate : null;
              return (
                <div key={code} className="bg-white border border-blue-100 rounded-2xl p-4 text-center shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all">
                  <p className="text-2xl leading-none mb-2">{meta?.flag ?? '🌐'}</p>
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">{code}</p>
                  <p className="text-base font-black text-gray-900 mt-1.5">{meta?.symbol}{inFX != null ? fmt(inFX, 2) : '—'}</p>
                  <p className="text-xs text-gray-400 mt-0.5">per tola</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="pt-2 border-t border-gray-100">
        <p className="text-xs text-gray-400">
          Prices auto-refresh every 5 minutes. Adjust your markups in{' '}
          <a href="/admin/prices" className="font-semibold text-amber-600 hover:underline">Prices</a>.
        </p>
      </div>
    </div>
  );
}