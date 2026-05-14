// pages/Super_Admin_Dashboard/Dashboard.jsx
import { useState, useEffect, useCallback } from "react";
import * as saAPI from "../../services/superAdminApi";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmt = (n, digits = 0) =>
  n != null && !isNaN(Number(n))
    ? Number(n).toLocaleString("en-PK", {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      })
    : "—";

const fmtUSD = (n) =>
  n != null ? `$${Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : "—";

// ─── Icons ────────────────────────────────────────────────────────────────────

const IconGold = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="w-full h-full">
    <circle cx="12" cy="12" r="9" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 7v10M9.5 9.5 12 7l2.5 2.5M9.5 14.5 12 17l2.5-2.5" />
  </svg>
);
const IconSilver = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="w-full h-full">
    <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0-8 4m8-4v10l-8 4m0-10L4 7m8 10V7" />
  </svg>
);
const IconShop = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="w-full h-full">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 22V12h6v10" />
  </svg>
);
const IconCurrency = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="w-full h-full">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);
const IconTrend = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="w-full h-full">
    <path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
  </svg>
);
const IconRefresh = ({ spin }) => (
  <svg className={`w-4 h-4 ${spin ? "animate-spin" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
  </svg>
);
const IconAlert = () => (
  <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
  </svg>
);
const IconCheck = () => (
  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
  </svg>
);
const IconDot = () => (
  <span className="w-2 h-2 rounded-full bg-current inline-block" />
);

// ─── Spinner ──────────────────────────────────────────────────────────────────

function PageSpinner() {
  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="flex flex-col items-center gap-4">
        <div className="relative w-16 h-16">
          <div className="absolute inset-0 rounded-full border-2 border-amber-100" />
          <div className="absolute inset-0 rounded-full border-2 border-t-amber-500 animate-spin" />
          <div className="absolute inset-3 rounded-full border border-amber-200/50" />
        </div>
        <p className="text-sm text-gray-400 font-medium tracking-widest uppercase">Loading dashboard…</p>
      </div>
    </div>
  );
}

// ─── Animated counter ─────────────────────────────────────────────────────────

function AnimatedValue({ value, prefix = "", suffix = "" }) {
  const [display, setDisplay] = useState("—");

  useEffect(() => {
    if (value == null || isNaN(Number(value))) { setDisplay("—"); return; }
    const target = Number(value);
    const duration = 900;
    const steps = 40;
    const stepTime = duration / steps;
    let current = 0;
    const increment = target / steps;
    const timer = setInterval(() => {
      current = Math.min(current + increment, target);
      setDisplay(Math.round(current).toLocaleString("en-PK"));
      if (current >= target) clearInterval(timer);
    }, stepTime);
    return () => clearInterval(timer);
  }, [value]);

  return <span>{prefix}{display}{suffix}</span>;
}

// ─── Price hero card ──────────────────────────────────────────────────────────

function PriceHeroCard({ label, myPrice, basePrice, diff, usdOz, accentFrom, accentTo, borderColor, icon, iconColor, delay = 0 }) {
  const hasDiff = diff != null && diff !== 0;

  return (
    <div
      className="relative rounded-3xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-500 hover:-translate-y-1"
      style={{ animationDelay: `${delay}ms` }}
    >
      {/* Gradient background */}
      <div className={`absolute inset-0 bg-linear-to-br ${accentFrom} ${accentTo}`} />

      {/* Subtle pattern overlay */}
      <div className="absolute inset-0 opacity-5"
        style={{ backgroundImage: "radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)", backgroundSize: "24px 24px" }} />

      {/* Border accent */}
      <div className={`absolute inset-0 rounded-3xl border ${borderColor}`} />

      <div className="relative p-6">
        {/* Header */}
        <div className="flex items-start justify-between mb-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-gray-500 mb-0.5">{label}</p>
            {usdOz != null && (
              <p className="text-xs text-gray-400 font-medium">{fmtUSD(usdOz)}/oz live</p>
            )}
          </div>
          <div className={`w-10 h-10 rounded-2xl bg-white/60 backdrop-blur flex items-center justify-center ${iconColor} p-2.5 shadow-sm`}>
            {icon}
          </div>
        </div>

        {/* Price */}
        <div className="mb-4">
          <p className="text-xs text-gray-500 font-medium mb-1">Your shop price</p>
          <p className="text-3xl font-black text-gray-900 leading-none tracking-tight">
            PKR <AnimatedValue value={myPrice} />
          </p>
          <p className="text-xs text-gray-400 mt-1">per tola (11.664 g)</p>
        </div>

        {/* Base + diff */}
        <div className="pt-4 border-t border-black/5 flex items-center justify-between flex-wrap gap-2">
          <div>
            <p className="text-xs text-gray-400">Live base</p>
            <p className="text-sm font-bold text-gray-700">PKR {fmt(basePrice)}</p>
          </div>
          {hasDiff ? (
            <span className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1.5 rounded-xl
              ${diff > 0 ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-600"}`}>
              {diff > 0 ? "+" : ""}PKR {fmt(diff)} markup
            </span>
          ) : (
            <span className="text-xs text-gray-400 bg-gray-100 px-2.5 py-1.5 rounded-xl font-medium">No markup</span>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Stat card ────────────────────────────────────────────────────────────────

function StatCard({ label, value, sub, icon, color, delay = 0 }) {
  return (
    <div
      className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-0.5"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start justify-between mb-3">
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center p-2 ${color}`}>
          {icon}
        </div>
      </div>
      <p className="text-2xl font-black text-gray-900 tracking-tight">{value}</p>
      <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mt-1">{label}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  );
}

// ─── Main dashboard ───────────────────────────────────────────────────────────

export default function Dashboard() {
  const [data, setData]         = useState(null);
  const [loading, setLoading]   = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError]       = useState("");

  const fetchDashboard = useCallback(async (isRefresh = false) => {
    setError("");
    isRefresh ? setRefreshing(true) : setLoading(true);
    try {
      const res = await saAPI.getDashboard();
      setData(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load dashboard. Is the backend running?");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchDashboard(); }, [fetchDashboard]);

  if (loading) return <PageSpinner />;

  if (error)
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="max-w-md w-full text-center space-y-4">
          <div className="w-16 h-16 rounded-3xl bg-red-50 flex items-center justify-center text-red-400 mx-auto">
            <IconAlert />
          </div>
          <div>
            <p className="text-xl font-bold text-gray-900">Dashboard unavailable</p>
            <p className="text-sm text-gray-500 mt-2">{error}</p>
          </div>
          <button
            onClick={() => fetchDashboard()}
            className="px-6 py-3 bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm rounded-2xl transition"
          >
            Try Again
          </button>
        </div>
      </div>
    );

  if (!data) return null;

  const { livePrices, shops } = data;
  const gold   = livePrices?.gold;
  const silver = livePrices?.silver;

  // Currencies — backend sends livePrices.currencies.adjusted map
  const currencies = livePrices?.currencies?.adjusted ?? livePrices?.currencies ?? {};

  const activeShops   = shops?.filter((s) => s.isActive)?.length ?? 0;
  const inactiveShops = (shops?.length ?? 0) - activeShops;

  const lastUpdated = livePrices?.lastUpdated
    ? new Date(livePrices.lastUpdated).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" })
    : null;

  const CURRENCY_META = {
    USD: { flag: "🇺🇸", symbol: "$",   name: "US Dollar"     },
    SAR: { flag: "🇸🇦", symbol: "﷼",   name: "Saudi Riyal"   },
    AED: { flag: "🇦🇪", symbol: "د.إ", name: "UAE Dirham"    },
    EUR: { flag: "🇪🇺", symbol: "€",   name: "Euro"          },
    GBP: { flag: "🇬🇧", symbol: "£",   name: "British Pound" },
  };

  return (
    <div className="min-h-screen bg-gray-50/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">

        {/* ── Page header ── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black text-gray-900 tracking-tight">Dashboard</h1>
            <p className="text-sm text-gray-500 mt-1">
              Live market overview · Your shop prices · All in one place
            </p>
          </div>
          <div className="flex items-center gap-3">
            {lastUpdated && (
              <p className="text-xs text-gray-400 hidden md:block">
                Updated: <span className="text-gray-600 font-semibold">{lastUpdated}</span>
              </p>
            )}
            <button
              onClick={() => fetchDashboard(true)}
              disabled={refreshing}
              className="flex items-center gap-2 px-4 py-2.5 rounded-2xl border border-gray-200 bg-white hover:bg-gray-50 text-sm font-semibold text-gray-700 shadow-sm transition disabled:opacity-50"
            >
              <IconRefresh spin={refreshing} />
              {refreshing ? "Refreshing…" : "Refresh"}
            </button>
          </div>
        </div>

        {/* ── Quick stats row ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Total Shops"
            value={shops?.length ?? "—"}
            sub={`${activeShops} active · ${inactiveShops} inactive`}
            icon={<IconShop />}
            color="bg-blue-50 text-blue-600"
            delay={0}
          />
          <StatCard
            label="Active Shops"
            value={activeShops}
            sub="Currently serving customers"
            icon={<IconTrend />}
            color="bg-emerald-50 text-emerald-600"
            delay={50}
          />
          <StatCard
            label="Gold USD/oz"
            value={gold?.priceUSD != null ? fmtUSD(gold.priceUSD) : "—"}
            sub="Live spot price"
            icon={<IconGold />}
            color="bg-amber-50 text-amber-600"
            delay={100}
          />
          <StatCard
            label="Silver USD/oz"
            value={silver?.priceUSD != null ? fmtUSD(silver.priceUSD) : "—"}
            sub="Live spot price"
            icon={<IconSilver />}
            color="bg-slate-50 text-slate-600"
            delay={150}
          />
        </div>

        {/* ── Price hero cards ── */}
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-gray-400 mb-4">Your Shop Prices (Live + Markup)</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
            <PriceHeroCard
              label="Gold 24 Karat"
              myPrice={gold?.myPrice_24k}
              basePrice={gold?.basePricePerTolaPKR}
              diff={gold?.diff_24k}
              usdOz={gold?.priceUSD}
              accentFrom="from-amber-50"
              accentTo="to-yellow-100"
              borderColor="border-yellow-200"
              icon={<IconGold />}
              iconColor="text-yellow-600"
              delay={0}
            />
            <PriceHeroCard
              label="Gold 23.85 Karat"
              myPrice={gold?.myPrice_2385k}
              basePrice={gold?.base2385PerTolaPKR ?? (gold?.basePricePerTolaPKR != null ? Math.round(gold.basePricePerTolaPKR * (23.85 / 24)) : null)}
              diff={gold?.diff_2385k}
              usdOz={gold?.priceUSD != null ? gold.priceUSD * (23.85 / 24) : null}
              accentFrom="from-orange-50"
              accentTo="to-amber-100"
              borderColor="border-amber-200"
              icon={<IconGold />}
              iconColor="text-amber-600"
              delay={80}
            />
            <PriceHeroCard
              label="Silver 999"
              myPrice={silver?.myPrice ?? silver?.basePricePerTolaPKR}
              basePrice={silver?.basePricePerTolaPKR}
              diff={silver?.diff_silver}
              usdOz={silver?.priceUSD}
              accentFrom="from-slate-50"
              accentTo="to-gray-100"
              borderColor="border-slate-200"
              icon={<IconSilver />}
              iconColor="text-slate-500"
              delay={160}
            />
          </div>
        </div>

        {/* ── Currency rates + Shops overview ── */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

          {/* Currency rates */}
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-5 border-b border-gray-50 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 p-2">
                  <IconCurrency />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-gray-900">Currency Rates</h3>
                  <p className="text-xs text-gray-400">Your adjusted rates (PKR)</p>
                </div>
              </div>
            </div>
            <div className="divide-y divide-gray-50">
              {Object.entries(currencies).length > 0 ? (
                Object.entries(currencies).map(([code, info]) => {
                  const meta = CURRENCY_META[code];
                  const rate = info?.adjustedRate ?? info?.rate ?? null;
                  const diff = info?.difference ?? 0;
                  // Gold price in this currency
                  const goldInCurr = gold?.myPrice_24k != null && rate
                    ? gold.myPrice_24k / rate
                    : null;

                  return (
                    <div key={code} className="flex items-center justify-between px-6 py-3.5 hover:bg-gray-50/70 transition-colors">
                      <div className="flex items-center gap-3">
                        <span className="text-xl leading-none">{meta?.flag ?? "🌐"}</span>
                        <div>
                          <p className="text-sm font-bold text-gray-900">{code}</p>
                          <p className="text-xs text-gray-400">{meta?.name ?? code}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-gray-900 font-mono">
                          PKR {rate != null ? fmt(rate, 2) : "—"}
                        </p>
                        <div className="flex items-center justify-end gap-1.5 mt-0.5">
                          {goldInCurr != null && (
                            <p className="text-xs text-gray-400">
                              Gold: {meta?.symbol}{fmt(goldInCurr, 2)}/tola
                            </p>
                          )}
                          {diff !== 0 && (
                            <span className={`text-xs font-bold ${diff > 0 ? "text-emerald-600" : "text-red-500"}`}>
                              ({diff > 0 ? "+" : ""}{fmt(diff, 2)})
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="px-6 py-8 text-center text-gray-400 text-sm">No currency data available</div>
              )}
            </div>
          </div>

          {/* Shops overview */}
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-5 border-b border-gray-50 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600 p-2">
                  <IconShop />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-gray-900">Shops Overview</h3>
                  <p className="text-xs text-gray-400">{shops?.length ?? 0} shops registered</p>
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="flex items-center gap-1 text-emerald-600 font-semibold">
                  <IconDot />{activeShops} active
                </span>
                {inactiveShops > 0 && (
                  <span className="flex items-center gap-1 text-red-400 font-semibold">
                    <IconDot />{inactiveShops} off
                  </span>
                )}
              </div>
            </div>

            <div className="divide-y divide-gray-50 max-h-80 overflow-y-auto">
              {shops?.length > 0 ? (
                shops.map((shop) => (
                  <div key={shop.id} className="flex items-center justify-between px-6 py-3.5 hover:bg-gray-50/70 transition-colors">
                    <div className="flex items-center gap-3 min-w-0">
                      {/* Shop avatar */}
                      {shop.shopLogo ? (
                        <img src={shop.shopLogo} alt={shop.shopName} className="w-9 h-9 rounded-xl object-cover shrink-0 border border-gray-100" />
                      ) : (
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-100 to-yellow-200 flex items-center justify-center shrink-0">
                          <span className="text-amber-700 font-black text-sm">
                            {shop.shopName?.charAt(0)?.toUpperCase() ?? "S"}
                          </span>
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-gray-900 truncate">{shop.shopName}</p>
                        <p className="text-xs text-gray-400 leading-relaxed">
  <span>24K: </span>
  <span className={`font-semibold ${shop.diff_24k > 0 ? "text-emerald-600" : shop.diff_24k < 0 ? "text-red-500" : "text-gray-400"}`}>
    {shop.diff_24k > 0 ? "+" : ""}{fmt(shop.diff_24k)}
  </span>
  <span className="mx-1 text-gray-200">·</span>
  <span>23.85K: </span>
  <span className={`font-semibold ${shop.diff_2385k > 0 ? "text-emerald-600" : shop.diff_2385k < 0 ? "text-red-500" : "text-gray-400"}`}>
    {shop.diff_2385k > 0 ? "+" : ""}{fmt(shop.diff_2385k)}
  </span>
  <span className="mx-1 text-gray-200">·</span>
  <span>Silver: </span>
  <span className={`font-semibold ${shop.diff_silver > 0 ? "text-emerald-600" : shop.diff_silver < 0 ? "text-red-500" : "text-gray-400"}`}>
    {shop.diff_silver != null ? (shop.diff_silver > 0 ? "+" : "") + fmt(shop.diff_silver) : "—"}
  </span>
</p>
                      </div>
                    </div>
                    <span className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-bold
                      ${shop.isActive ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"}`}>
                      {shop.isActive ? <IconCheck /> : null}
                      {shop.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>
                ))
              ) : (
                <div className="px-6 py-12 text-center">
                  <div className="w-12 h-12 rounded-2xl bg-gray-50 flex items-center justify-center mx-auto mb-3 text-gray-300 p-3">
                    <IconShop />
                  </div>
                  <p className="text-sm text-gray-400 font-medium">No shops created yet</p>
                  <p className="text-xs text-gray-300 mt-1">Create your first shop admin to get started</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── Gold price in all currencies strip ── */}
        {gold?.myPrice_24k != null && Object.keys(currencies).length > 0 && (
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-gray-400 mb-4">Gold 24K in All Currencies (per tola, at your rates)</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {Object.entries(currencies).map(([code, info]) => {
                const meta   = CURRENCY_META[code];
                const rate   = info?.adjustedRate ?? info?.rate ?? null;
                const inFX   = rate && gold.myPrice_24k ? gold.myPrice_24k / rate : null;
                return (
                  <div key={code}
                    className="bg-white border border-gray-100 rounded-2xl p-4 text-center shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-300">
                    <p className="text-2xl leading-none mb-2">{meta?.flag ?? "🌐"}</p>
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">{code}</p>
                    <p className="text-base font-black text-gray-900 mt-1.5">
                      {meta?.symbol}{inFX != null ? fmt(inFX, 2) : "—"}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">per tola</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── Footer timestamp ── */}
        <div className="flex items-center justify-between pt-2 border-t border-gray-100">
          <p className="text-xs text-gray-400">
            All prices are live and updated every 5 minutes. Adjust markups in{" "}
            <span className="font-semibold text-gray-600">Price Management</span>.
          </p>
          {lastUpdated && (
            <p className="text-xs text-gray-400 hidden sm:block">
              Last refresh: <span className="font-semibold text-gray-600">{lastUpdated}</span>
            </p>
          )}
        </div>

      </div>
    </div>
  );
}