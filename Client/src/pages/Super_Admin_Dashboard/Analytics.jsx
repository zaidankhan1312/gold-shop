import { useState, useEffect, useCallback, useRef } from "react";
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";
import * as saAPI from "../../services/superAdminApi";

// ─── Constants ────────────────────────────────────────────────────────────────

const MONTH_NAMES = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

const GOLD_PALETTE  = ["#F59E0B","#D97706","#B45309","#92400E"];
const SILVER_PALETTE= ["#94A3B8","#64748B","#475569","#334155"];
const STATUS_COLORS = {
  completed: "#10B981",
  pending:   "#F59E0B",
  cancelled: "#EF4444",
  processing:"#6366F1",
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmt = (n, digits = 0) =>
  n != null && !isNaN(Number(n))
    ? Number(n).toLocaleString("en-PK", { minimumFractionDigits: digits, maximumFractionDigits: digits })
    : "—";

const fmtCompact = (n) => {
  if (n == null || isNaN(n)) return "—";
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (Math.abs(n) >= 1_000)     return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
};

const pct = (a, b) => (b ? ((a / b) * 100).toFixed(1) : "0");

// ─── Icons ────────────────────────────────────────────────────────────────────

const Ico = ({ d, className = "w-5 h-5" }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}>
    <path strokeLinecap="round" strokeLinejoin="round" d={d} />
  </svg>
);

const ICONS = {
  refresh:  "M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15",
  shops:    "M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z M9 22V12h6v10",
  users:    "M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z",
  orders:   "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2",
  revenue:  "M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
  gold:     "M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4",
  silver:   "M12 2C8 8 5 12 5 15.5a7 7 0 0014 0C19 12 16 8 12 2z",
  trend:    "M13 7h8m0 0v8m0-8l-8 8-4-4-6 6",
  alert:    "M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z",
  calendar: "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z",
  check:    "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z",
  down:     "M17 13l-5 5m0 0l-5-5m5 5V6",
  up:       "M7 11l5-5m0 0l5 5m-5-5v12",
  sparkle:  "M5 3l1.5 4.5L11 9.5l-4.5 1.5L5 16l-1.5-5L-1 9.5l4.5-1.5L5 3zm14 0l1 3 3 1-3 1-1 3-1-3-3-1 3-1 1-3z",
  dot:      "M12 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0",
};

// ─── API wrapper ──────────────────────────────────────────────────────────────

async function fetchAnalytics() { return saAPI.getAnalytics(); }
async function fetchDashboard() { return saAPI.getDashboard(); }
async function fetchAllPrices() { return saAPI.getAllPrices(); }

// ─── Spinner ──────────────────────────────────────────────────────────────────

function Spinner({ size = "md" }) {
  const sz = size === "sm" ? "w-6 h-6" : "w-12 h-12";
  return (
    <div className={`relative ${sz}`}>
      <div className="absolute inset-0 rounded-full border-2 border-amber-200" />
      <div className="absolute inset-0 rounded-full border-2 border-t-amber-500 animate-spin" />
    </div>
  );
}

// ─── Stat card (light theme) ──────────────────────────────────────────────────

function StatCard({ label, value, sub, icon, accent = "amber", trend, loading }) {
  const accents = {
    amber:   { bg: "bg-amber-50",   icon: "text-amber-600",   border: "border-amber-200",  val: "text-amber-700"  },
    emerald: { bg: "bg-emerald-50", icon: "text-emerald-600", border: "border-emerald-200", val: "text-emerald-700"},
    blue:    { bg: "bg-blue-50",    icon: "text-blue-600",    border: "border-blue-200",   val: "text-blue-700"   },
    rose:    { bg: "bg-rose-50",    icon: "text-rose-600",    border: "border-rose-200",   val: "text-rose-700"   },
    slate:   { bg: "bg-slate-100",  icon: "text-slate-600",   border: "border-slate-200",  val: "text-slate-700"  },
    violet:  { bg: "bg-violet-50",  icon: "text-violet-600",  border: "border-violet-200", val: "text-violet-700" },
  };
  const a = accents[accent] ?? accents.amber;

  return (
    <div className={`relative rounded-2xl border ${a.border} bg-white overflow-hidden group hover:shadow-md transition-all duration-300`}>
      <div className="relative p-5">
        <div className="flex items-start justify-between mb-4">
          <div className={`w-10 h-10 rounded-xl ${a.bg} flex items-center justify-center ${a.icon}`}>
            <Ico d={icon} className="w-5 h-5" />
          </div>
          {trend != null && (
            <span className={`flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-lg
              ${trend >= 0 ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"}`}>
              <Ico d={trend >= 0 ? ICONS.up : ICONS.down} className="w-3 h-3" />
              {Math.abs(trend)}%
            </span>
          )}
        </div>
        {loading ? (
          <div className="h-8 w-24 bg-gray-200 rounded-lg animate-pulse mb-1" />
        ) : (
          <p className={`text-3xl font-black tracking-tight ${a.val}`}>{value}</p>
        )}
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest mt-1">{label}</p>
        {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
      </div>
    </div>
  );
}

// ─── Section header (light) ───────────────────────────────────────────────────

function SectionHeader({ title, sub }) {
  return (
    <div className="mb-5">
      <h2 className="text-base font-black text-gray-900 tracking-tight">{title}</h2>
      {sub && <p className="text-xs text-gray-500 mt-0.5">{sub}</p>}
    </div>
  );
}

// ─── Panel wrapper (light card) ───────────────────────────────────────────────

function Panel({ children, className = "" }) {
  return (
    <div className={`rounded-2xl border border-gray-200 bg-white p-5 shadow-sm ${className}`}>
      {children}
    </div>
  );
}

// ─── Custom chart tooltip (light) ─────────────────────────────────────────────

function ChartTooltip({ active, payload, label, prefix = "", suffix = "" }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-gray-200 rounded-xl px-4 py-3 shadow-lg text-xs">
      <p className="text-gray-500 mb-2 font-semibold">{label}</p>
      {payload.map((p, i) => (
        <div key={i} className="flex items-center gap-2 text-gray-900 font-bold">
          <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          {p.name}: {prefix}{fmt(p.value)}{suffix}
        </div>
      ))}
    </div>
  );
}

// ─── Price history row ────────────────────────────────────────────────────────

function PriceRow({ record, index }) {
  const date = new Date(record.createdAt);
  return (
    <div className={`flex items-center gap-4 py-3 ${index > 0 ? "border-t border-gray-100" : ""}`}>
      <div className="w-8 h-8 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600 shrink-0">
        <Ico d={ICONS.gold} className="w-3.5 h-3.5" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-black text-gray-900">24K: PKR {fmt(record.adjustedPrice_24k)}</span>
          <span className="text-gray-300">·</span>
          <span className="text-xs text-gray-500">23.85K: PKR {fmt(record.adjustedPrice_2385k)}</span>
        </div>
        <p className="text-[10px] text-gray-400 mt-0.5">
          Base {fmt(record.basePricePerTolaPKR)} · Diff 24K: {record.diff_24k >= 0 ? "+" : ""}{fmt(record.diff_24k)} · 23.85K: {record.diff_2385k >= 0 ? "+" : ""}{fmt(record.diff_2385k)}
        </p>
      </div>
      <div className="text-right shrink-0">
        <p className="text-[10px] text-gray-500">{date.toLocaleDateString("en-PK", { month: "short", day: "numeric" })}</p>
        <p className="text-[10px] text-gray-400">{date.toLocaleTimeString("en-PK", { hour: "2-digit", minute: "2-digit" })}</p>
      </div>
    </div>
  );
}

// ─── Shop performance row ─────────────────────────────────────────────────────

function ShopRow({ shop, maxSales, index }) {
  const salesPct = maxSales > 0 ? (shop.totalSales / maxSales) * 100 : 0;
  return (
    <div className={`flex items-center gap-4 py-3 ${index > 0 ? "border-t border-gray-100" : ""}`}>
      <div className="w-7 h-7 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600 shrink-0 text-xs font-black">
        {index + 1}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-black text-gray-900 truncate">{shop.shopName}</p>
        <div className="mt-1.5 h-1.5 rounded-full bg-gray-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-amber-500 transition-all duration-700"
            style={{ width: `${salesPct}%` }}
          />
        </div>
      </div>
      <div className="text-right shrink-0">
        <p className="text-xs font-black text-amber-600">PKR {fmtCompact(shop.totalSales ?? 0)}</p>
        <p className="text-[10px] text-gray-400">{shop.salesCount ?? 0} sales</p>
      </div>
    </div>
  );
}

// ─── Live price tile (light) ──────────────────────────────────────────────────

function PriceTile({ label, base, adjusted, diff, accent = "amber" }) {
  const positive = (diff ?? 0) >= 0;
  const accents = {
    amber: { bg: "bg-amber-50", border: "border-amber-200", val: "text-amber-700", label: "text-amber-600" },
    slate: { bg: "bg-slate-50", border: "border-slate-200", val: "text-slate-700", label: "text-slate-600" },
  };
  const a = accents[accent];
  return (
    <div className={`rounded-xl border ${a.border} ${a.bg} p-4`}>
      <p className={`text-[10px] font-black uppercase tracking-widest ${a.label} mb-1`}>{label}</p>
      <p className={`text-xl font-black ${a.val}`}>PKR {fmt(adjusted ?? base)}</p>
      <div className="flex items-center gap-2 mt-1">
        <span className="text-[10px] text-gray-500">Base: {fmt(base)}</span>
        {diff != null && (
          <span className={`text-[10px] font-bold ${positive ? "text-emerald-600" : "text-rose-600"}`}>
            {positive ? "+" : ""}{fmt(diff)}
          </span>
        )}
      </div>
    </div>
  );
}

// ─── Main Analytics component ─────────────────────────────────────────────────

export default function Analytics() {
  const [analytics,  setAnalytics]  = useState(null);
  const [dashboard,  setDashboard]  = useState(null);
  const [prices,     setPrices]     = useState(null);
  const [loading,    setLoading]    = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error,      setError]      = useState("");
  const [lastUpdated,setLastUpdated]= useState(null);
  const intervalRef = useRef(null);

  // ── Fetch all data in parallel ─────────────────────────────────────────────
  const loadAll = useCallback(async (isRefresh = false) => {
    isRefresh ? setRefreshing(true) : setLoading(true);
    setError("");
    try {
      const [aRes, dRes, pRes] = await Promise.allSettled([
        fetchAnalytics(),
        fetchDashboard(),
        fetchAllPrices(),
      ]);

      if (aRes.status === "fulfilled") setAnalytics(aRes.value?.data ?? aRes.value);
      if (dRes.status === "fulfilled") setDashboard(dRes.value?.data ?? dRes.value);
      if (pRes.status === "fulfilled") setPrices(pRes.value?.data ?? pRes.value);

      if (aRes.status === "rejected" && dRes.status === "rejected") {
        setError("Failed to load analytics data. Please check your connection.");
      }
      setLastUpdated(new Date());
    } catch (e) {
      setError(e?.response?.data?.message || e?.message || "Unexpected error");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
    intervalRef.current = setInterval(() => loadAll(true), 5 * 60 * 1000);
    return () => clearInterval(intervalRef.current);
  }, [loadAll]);

  // ── Derived data ──────────────────────────────────────────────────────────

  const monthlyData = (analytics?.monthlyTrend ?? []).map((m) => ({
    month:   MONTH_NAMES[(m._id?.month ?? 1) - 1],
    orders:  m.count    ?? 0,
    revenue: m.revenue  ?? 0,
  }));

  const orderStatusData = analytics ? [
    { name: "Completed",  value: analytics.orders?.completed  ?? 0, color: STATUS_COLORS.completed  },
    { name: "Pending",    value: analytics.orders?.pending    ?? 0, color: STATUS_COLORS.pending    },
    { name: "Cancelled",  value: analytics.orders?.cancelled  ?? 0, color: STATUS_COLORS.cancelled  },
    { name: "Processing", value: analytics.orders?.processing ?? 0, color: STATUS_COLORS.processing },
  ].filter(d => d.value > 0) : [];

  const shops = analytics?.shopPerformance ?? [];
  const maxSales = Math.max(...shops.map(s => s.totalSales ?? 0), 1);

  const priceHistory = analytics?.priceHistory ?? [];

  const liveGold   = dashboard?.livePrices?.gold;
  const liveSilver = dashboard?.livePrices?.silver;
  const liveCurrencies = dashboard?.livePrices?.currencies?.adjusted ?? {};

  const totalRevenue  = analytics?.revenue?.total      ?? 0;
  const avgPerOrder   = analytics?.revenue?.avgPerOrder ?? 0;
  const totalOrders   = analytics?.orders?.total        ?? 0;
  const completedOrders = analytics?.orders?.completed  ?? 0;
  const totalAdmins   = analytics?.users?.totalAdmins   ?? 0;
  const activeAdmins  = analytics?.users?.activeAdmins  ?? 0;
  const totalCustomers= analytics?.users?.totalCustomers ?? 0;
  const approvedCust  = analytics?.users?.approvedCustomers ?? 0;
  const completionRate= pct(completedOrders, totalOrders);

  // ── Loading state ─────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Spinner />
          <p className="text-amber-600 text-sm font-semibold tracking-widest uppercase">Loading analytics…</p>
        </div>
      </div>
    );
  }

  if (error && !analytics && !dashboard) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-8">
        <div className="text-center space-y-4 max-w-sm">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-500 mx-auto">
            <Ico d={ICONS.alert} className="w-7 h-7" />
          </div>
          <p className="text-gray-900 font-black text-lg">Data Unavailable</p>
          <p className="text-gray-500 text-sm">{error}</p>
          <button
            onClick={() => loadAll()}
            className="px-6 py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-sm font-black rounded-xl transition"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 pb-16">
      {/* ─ Top bar ─────────────────────────────────────────────────────────── */}
      <div className="sticky top-0 z-20 bg-white/80 backdrop-blur border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between max-w-screen-2xl mx-auto">
          <div>
            <h1 className="text-xl font-black tracking-tight text-gray-900">System Analytics</h1>
            <p className="text-xs text-gray-500 mt-0.5">
              {lastUpdated
                ? `Updated ${lastUpdated.toLocaleTimeString("en-PK", { hour: "2-digit", minute: "2-digit" })}`
                : "Live data"} · Auto-refreshes every 5 min
            </p>
          </div>
          <button
            onClick={() => loadAll(true)}
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-sm font-semibold text-gray-700 shadow-sm transition disabled:opacity-50"
          >
            <Ico d={ICONS.refresh} className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
        </div>
      </div>

      <div className="max-w-screen-2xl mx-auto px-6 pt-8 space-y-10">

        {/* ─ KPI grid ──────────────────────────────────────────────────────── */}
        <section>
          <SectionHeader title="Key Metrics" sub="System-wide performance snapshot" />
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            <StatCard
              label="Total Revenue"
              value={`PKR ${fmtCompact(totalRevenue)}`}
              sub={`Avg ${fmtCompact(avgPerOrder)}/order`}
              icon={ICONS.revenue}
              accent="amber"
            />
            <StatCard
              label="Total Orders"
              value={fmt(totalOrders)}
              sub={`${completionRate}% completion`}
              icon={ICONS.orders}
              accent="violet"
            />
            <StatCard
              label="Completed"
              value={fmt(completedOrders)}
              sub={`${pct(completedOrders, totalOrders)}% of orders`}
              icon={ICONS.check}
              accent="emerald"
            />
            <StatCard
              label="Pending"
              value={fmt(analytics?.orders?.pending ?? 0)}
              sub="Awaiting action"
              icon={ICONS.alert}
              accent="rose"
            />
            <StatCard
              label="Shop Admins"
              value={`${activeAdmins}/${totalAdmins}`}
              sub={`${totalAdmins - activeAdmins} inactive`}
              icon={ICONS.shops}
              accent="blue"
            />
            <StatCard
              label="Customers"
              value={fmt(totalCustomers)}
              sub={`${approvedCust} approved`}
              icon={ICONS.users}
              accent="slate"
            />
          </div>
        </section>

        {/* ─ Revenue + Order trend charts ───────────────────────────────────── */}
        <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* Revenue trend */}
          <Panel>
            <SectionHeader
              title="Revenue Trend"
              sub={`Last ${monthlyData.length} months · PKR`}
            />
            {monthlyData.length === 0 ? (
              <div className="h-52 flex items-center justify-center text-gray-400 text-sm">No monthly data yet</div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={monthlyData} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                  <defs>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#F59E0B" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#F59E0B" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis dataKey="month" tick={{ fill: "#6B7280", fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tickFormatter={fmtCompact} tick={{ fill: "#6B7280", fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip prefix="PKR " />} />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    name="Revenue"
                    stroke="#F59E0B"
                    strokeWidth={2}
                    fill="url(#revGrad)"
                    dot={{ r: 3, fill: "#F59E0B", stroke: "#F59E0B" }}
                    activeDot={{ r: 5, fill: "#FBBF24" }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </Panel>

          {/* Orders trend */}
          <Panel>
            <SectionHeader
              title="Order Volume"
              sub={`Last ${monthlyData.length} months`}
            />
            {monthlyData.length === 0 ? (
              <div className="h-52 flex items-center justify-center text-gray-400 text-sm">No monthly data yet</div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={monthlyData} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis dataKey="month" tick={{ fill: "#6B7280", fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "#6B7280", fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip suffix=" orders" />} />
                  <Bar dataKey="orders" name="Orders" fill="#6366F1" radius={[4, 4, 0, 0]}>
                    {monthlyData.map((_, i) => (
                      <Cell
                        key={i}
                        fill={i === monthlyData.length - 1 ? "#818CF8" : "#6366F1"}
                        opacity={0.8 + (i / monthlyData.length) * 0.2}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </Panel>
        </section>

        {/* ─ Order status donut + Shop leaderboard ─────────────────────────── */}
        <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* Donut */}
          <Panel>
            <SectionHeader title="Order Status Breakdown" sub="Distribution by current status" />
            {orderStatusData.length === 0 ? (
              <div className="h-52 flex items-center justify-center text-gray-400 text-sm">No order data</div>
            ) : (
              <div className="flex items-center gap-6">
                <div className="relative">
                  <ResponsiveContainer width={180} height={180}>
                    <PieChart>
                      <Pie
                        data={orderStatusData}
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={80}
                        paddingAngle={3}
                        dataKey="value"
                        strokeWidth={0}
                      >
                        {orderStatusData.map((entry, i) => (
                          <Cell key={i} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        content={({ active, payload }) =>
                          active && payload?.length ? (
                            <div className="bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs shadow-md">
                              <p className="text-gray-900 font-bold">{payload[0].name}</p>
                              <p className="text-gray-500">{payload[0].value} orders ({pct(payload[0].value, totalOrders)}%)</p>
                            </div>
                          ) : null
                        }
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <p className="text-xl font-black text-gray-900">{fmt(totalOrders)}</p>
                    <p className="text-[10px] text-gray-500 uppercase tracking-wider">Total</p>
                  </div>
                </div>
                <div className="flex-1 space-y-3">
                  {orderStatusData.map((d) => (
                    <div key={d.name} className="flex items-center gap-3">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: d.color }} />
                      <span className="text-xs text-gray-600 flex-1">{d.name}</span>
                      <span className="text-xs font-black text-gray-900">{fmt(d.value)}</span>
                      <span className="text-[10px] text-gray-400 w-10 text-right">{pct(d.value, totalOrders)}%</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Panel>

          {/* Shop leaderboard */}
          <Panel>
            <SectionHeader title="Shop Performance" sub="Ranked by total sales" />
            {shops.length === 0 ? (
              <div className="text-center py-10 text-gray-400 text-sm">No shop data</div>
            ) : (
              <div>
                {shops
                  .sort((a, b) => (b.totalSales ?? 0) - (a.totalSales ?? 0))
                  .slice(0, 6)
                  .map((shop, i) => (
                    <ShopRow key={shop._id ?? i} shop={shop} maxSales={maxSales} index={i} />
                  ))}
              </div>
            )}
          </Panel>
        </section>

        {/* ─ Live prices ───────────────────────────────────────────────────── */}
        {(liveGold || liveSilver) && (
          <section>
            <SectionHeader title="Live Spot Prices" sub="Real-time PKR/tola · Fetched from live feeds" />
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {liveGold && (
                <>
                  <PriceTile
                    label="Gold 24K"
                    base={liveGold.basePricePerTolaPKR}
                    adjusted={liveGold.myPrice_24k}
                    diff={liveGold.diff_24k}
                    accent="amber"
                  />
                  <PriceTile
                    label="Gold 23.85K"
                    base={liveGold.base2385PerTolaPKR}
                    adjusted={liveGold.myPrice_2385k}
                    diff={liveGold.diff_2385k}
                    accent="amber"
                  />
                </>
              )}
              {liveSilver && (
                <PriceTile
                  label="Silver 999"
                  base={liveSilver.basePricePerTolaPKR}
                  adjusted={liveSilver.myPrice}
                  diff={liveSilver.diff_silver}
                  accent="slate"
                />
              )}
              {/* Currency rates */}
              {Object.entries(liveCurrencies).slice(0, 2).map(([code, cur]) => (
                <div key={code} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                  <p className="text-[10px] font-black uppercase tracking-widest text-blue-600 mb-1">{cur.name ?? code}</p>
                  <p className="text-xl font-black text-blue-700">PKR {fmt(cur.adjustedRate ?? cur.rate, 2)}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[10px] text-gray-500">Live: {fmt(cur.rate, 2)}</span>
                    {cur.difference != null && (
                      <span className={`text-[10px] font-bold ${cur.difference >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                        {cur.difference >= 0 ? "+" : ""}{fmt(cur.difference, 2)}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ─ Users breakdown ────────────────────────────────────────────────── */}
        <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* Admin status bar chart */}
          <Panel>
            <SectionHeader title="Admin Activity" sub="Shop admin status breakdown" />
            <div className="space-y-4">
              {[
                { label: "Active Admins",   val: activeAdmins,               total: totalAdmins,   color: "#10B981" },
                { label: "Inactive Admins", val: totalAdmins - activeAdmins, total: totalAdmins,   color: "#EF4444" },
                { label: "Approved Customers", val: approvedCust,            total: totalCustomers, color: "#6366F1" },
                { label: "Pending Customers",  val: totalCustomers - approvedCust, total: totalCustomers, color: "#F59E0B" },
              ].map(({ label, val, total, color }) => {
                const p = total > 0 ? (val / total) * 100 : 0;
                return (
                  <div key={label}>
                    <div className="flex justify-between mb-1.5">
                      <span className="text-xs text-gray-500 font-semibold">{label}</span>
                      <span className="text-xs text-gray-900 font-black">{fmt(val)} <span className="text-gray-400 font-normal">/ {fmt(total)}</span></span>
                    </div>
                    <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{ width: `${p}%`, background: color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </Panel>

          {/* Summary table */}
          <Panel>
            <SectionHeader title="System Summary" sub="All-time totals" />
            <div className="space-y-0">
              {[
                { label: "Total Revenue",           val: `PKR ${fmt(totalRevenue)}`,   icon: ICONS.revenue, accent: "text-amber-600"   },
                { label: "Average Order Value",     val: `PKR ${fmt(avgPerOrder)}`,    icon: ICONS.orders,  accent: "text-violet-600"  },
                { label: "Completion Rate",         val: `${completionRate}%`,          icon: ICONS.check,   accent: "text-emerald-600" },
                { label: "Total Shop Admins",       val: fmt(totalAdmins),             icon: ICONS.shops,   accent: "text-blue-600"    },
                { label: "Total Customers",         val: fmt(totalCustomers),           icon: ICONS.users,   accent: "text-slate-600"   },
                { label: "Price Updates (Gold)",    val: fmt(priceHistory.length),      icon: ICONS.gold,    accent: "text-amber-600"   },
              ].map(({ label, val, icon, accent }, i) => (
                <div key={label} className={`flex items-center gap-3 py-3 ${i > 0 ? "border-t border-gray-100" : ""}`}>
                  <span className={`${accent}`}><Ico d={icon} className="w-4 h-4" /></span>
                  <span className="text-xs text-gray-500 flex-1">{label}</span>
                  <span className="text-xs font-black text-gray-900">{val}</span>
                </div>
              ))}
            </div>
          </Panel>
        </section>

        {/* ─ Price history ──────────────────────────────────────────────────── */}
        {priceHistory.length > 0 && (
          <section>
            <Panel>
              <div className="flex items-center justify-between mb-5">
                <SectionHeader title="Gold Price History" sub={`Last ${priceHistory.length} updates`} />
              </div>

              {/* Mini sparkline */}
              {priceHistory.length >= 2 && (
                <div className="mb-5">
                  <ResponsiveContainer width="100%" height={80}>
                    <LineChart
                      data={[...priceHistory].reverse().map((r, i) => ({
                        i,
                        price24k: r.adjustedPrice_24k,
                      }))}
                      margin={{ top: 4, right: 4, bottom: 4, left: 4 }}
                    >
                      <Line
                        type="monotone"
                        dataKey="price24k"
                        stroke="#F59E0B"
                        strokeWidth={2}
                        dot={false}
                      />
                      <Tooltip
                        content={({ active, payload }) =>
                          active && payload?.length ? (
                            <div className="bg-white border border-gray-200 rounded-lg px-3 py-1.5 text-xs shadow-md">
                              <span className="text-amber-600 font-bold">24K: PKR {fmt(payload[0].value)}</span>
                            </div>
                          ) : null
                        }
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}

              <div>
                {priceHistory.map((record, i) => (
                  <PriceRow key={record._id ?? i} record={record} index={i} />
                ))}
              </div>
            </Panel>
          </section>
        )}

        {/* ─ Currency rates grid ───────────────────────────────────────────── */}
        {Object.keys(liveCurrencies).length > 0 && (
          <section>
            <SectionHeader title="Currency Rates" sub="Live rates with adjustments · PKR per 1 foreign unit" />
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {Object.entries(liveCurrencies).map(([code, cur]) => (
                <div key={code} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-black uppercase tracking-widest text-blue-600">{code}</span>
                    <span className="text-[10px] text-gray-500">{cur.symbol}</span>
                  </div>
                  <p className="text-lg font-black text-gray-900">PKR {fmt(cur.adjustedRate ?? cur.rate, 2)}</p>
                  <div className="mt-1 space-y-0.5">
                    <p className="text-[10px] text-gray-500">Live: {fmt(cur.rate, 2)}</p>
                    {cur.difference != null && (
                      <p className={`text-[10px] font-bold ${cur.difference >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                        Adj: {cur.difference >= 0 ? "+" : ""}{fmt(cur.difference, 2)}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ─ Footer note ───────────────────────────────────────────────────── */}
        <div className="text-center pt-4 border-t border-gray-200">
          <p className="text-xs text-gray-400">
            Data from live price feeds · Cached 5 min · All amounts in PKR
          </p>
        </div>

      </div>
    </div>
  );
}