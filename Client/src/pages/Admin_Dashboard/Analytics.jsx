// frontend/src/pages/Admin_Dashboard/Analytics.jsx
import { useState, useEffect, useCallback, useRef } from "react";
import {
  AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from "recharts";
import * as adminAPI from "../../services/adminApi";

// ─── Constants ────────────────────────────────────────────────────────────────

const MONTH_NAMES = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

const STATUS_COLORS = {
  completed:  "#10B981",
  approved:   "#8B5CF6",
  pending:    "#F59E0B",
  rejected:   "#EF4444",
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
  users:    "M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z",
  orders:   "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2",
  revenue:  "M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
  gold:     "M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4",
  alert:    "M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z",
  calendar: "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z",
  check:    "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z",
  up:       "M7 11l5-5m0 0l5 5m-5-5v12",
  down:     "M17 13l-5 5m0 0l-5-5m5 5V6",
  star:     "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z",
  flag:     "M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21l-3 6 3 6h-8.5l-1-1H5a2 2 0 00-2 2zm9-13.5V9",
  shop:     "M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z M9 22V12h6v10",
};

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

// ─── Stat card ────────────────────────────────────────────────────────────────

function StatCard({ label, value, sub, icon, accent = "amber", trend, loading }) {
  const accents = {
    amber:   { bg: "bg-amber-50",   icon: "text-amber-600",   border: "border-amber-200",  val: "text-amber-700"  },
    emerald: { bg: "bg-emerald-50", icon: "text-emerald-600", border: "border-emerald-200", val: "text-emerald-700"},
    blue:    { bg: "bg-blue-50",    icon: "text-blue-600",    border: "border-blue-200",   val: "text-blue-700"   },
    rose:    { bg: "bg-rose-50",    icon: "text-rose-600",    border: "border-rose-200",   val: "text-rose-700"   },
    slate:   { bg: "bg-slate-100",  icon: "text-slate-600",   border: "border-slate-200",  val: "text-slate-700"  },
    violet:  { bg: "bg-violet-50",  icon: "text-violet-600",  border: "border-violet-200", val: "text-violet-700" },
    cyan:    { bg: "bg-cyan-50",    icon: "text-cyan-600",    border: "border-cyan-200",   val: "text-cyan-700"   },
  };
  const a = accents[accent] ?? accents.amber;

  return (
    <div className={`rounded-2xl border ${a.border} bg-white overflow-hidden group hover:shadow-md transition-all duration-300`}>
      <div className="p-4">
        <div className="flex items-center justify-between mb-2">
          <div className={`w-8 h-8 rounded-lg ${a.bg} flex items-center justify-center ${a.icon}`}>
            <Ico d={icon} className="w-4 h-4" />
          </div>
          {trend != null && (
            <span className={`flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md
              ${trend >= 0 ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"}`}>
              <Ico d={trend >= 0 ? ICONS.up : ICONS.down} className="w-3 h-3" />
              {Math.abs(trend)}%
            </span>
          )}
        </div>
        {loading ? (
          <div className="h-7 w-20 bg-gray-200 rounded-md animate-pulse mb-1" />
        ) : (
          <p className={`text-2xl font-black tracking-tight ${a.val}`}>{value}</p>
        )}
        <p className="text-[11px] font-semibold text-gray-500 uppercase tracking-widest mt-0.5">{label}</p>
        {sub && <p className="text-[10px] text-gray-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

// ─── Section header ───────────────────────────────────────────────────────────

function SectionHeader({ title, sub }) {
  return (
    <div className="mb-5">
      <h2 className="text-base font-black text-gray-900 tracking-tight">{title}</h2>
      {sub && <p className="text-xs text-gray-500 mt-0.5">{sub}</p>}
    </div>
  );
}

// ─── Panel wrapper ────────────────────────────────────────────────────────────

function Panel({ children, className = "" }) {
  return (
    <div className={`rounded-2xl border border-gray-200 bg-white p-5 shadow-sm ${className}`}>
      {children}
    </div>
  );
}

// ─── Custom chart tooltip ─────────────────────────────────────────────────────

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
          <span className="text-xs font-black text-gray-900">24K Sell: PKR {fmt(record.adjustedPrice_24k)}</span>
          <span className="text-gray-300">·</span>
          <span className="text-xs text-gray-500">23.85K Sell: PKR {fmt(record.adjustedPrice_2385k)}</span>
        </div>
        <div className="flex items-center gap-2 flex-wrap mt-0.5">
          {record.adjustedBuyPrice_24k != null && (
            <>
              <span className="text-xs font-black text-blue-700">24K Buy: PKR {fmt(record.adjustedBuyPrice_24k)}</span>
              <span className="text-gray-300">·</span>
            </>
          )}
          {record.adjustedBuyPrice_2385k != null && (
            <span className="text-xs text-blue-500">23.85K Buy: PKR {fmt(record.adjustedBuyPrice_2385k)}</span>
          )}
        </div>
        <p className="text-[10px] text-gray-400 mt-0.5">
          Base {fmt(record.basePricePerTolaPKR)} · Diff: {record.diff_24k >= 0 ? "+" : ""}{fmt(record.diff_24k)}
        </p>
      </div>
      <div className="text-right shrink-0">
        <p className="text-[10px] text-gray-500">{date.toLocaleDateString("en-PK", { month: "short", day: "numeric" })}</p>
        <p className="text-[10px] text-gray-400">{date.toLocaleTimeString("en-PK", { hour: "2-digit", minute: "2-digit" })}</p>
      </div>
    </div>
  );
}

// ─── Weekly Bar Chart Component ───────────────────────────────────────────────

function WeeklyBarChart({ data }) {
  if (!data || data.length === 0 || data.every(d => d.totalOrders === 0)) {
    return (
      <div className="h-64 flex items-center justify-center text-gray-400 text-sm">
        No order data for this week
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
        <XAxis dataKey="day" tick={{ fill: "#6B7280", fontSize: 11 }} axisLine={false} tickLine={false} />
        <YAxis tickFormatter={fmtCompact} tick={{ fill: "#6B7280", fontSize: 11 }} axisLine={false} tickLine={false} />
        <Tooltip
          content={({ active, payload, label }) => {
            if (!active || !payload?.length) return null;
            const sales = payload.find(p => p.dataKey === 'sales')?.value || 0;
            const buys = payload.find(p => p.dataKey === 'buys')?.value || 0;
            const salesCount = payload.find(p => p.dataKey === 'salesCount')?.value || 0;
            const buysCount = payload.find(p => p.dataKey === 'buysCount')?.value || 0;
            return (
              <div className="bg-white border border-gray-200 rounded-xl px-4 py-3 shadow-lg text-xs">
                <p className="text-gray-500 mb-2 font-semibold">{label}</p>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span className="text-gray-600">Sales:</span>
                    <span className="font-bold text-emerald-600">PKR {fmt(sales)}</span>
                    <span className="text-gray-400">({salesCount} orders)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    <span className="text-gray-600">Buys:</span>
                    <span className="font-bold text-amber-600">PKR {fmt(buys)}</span>
                    <span className="text-gray-400">({buysCount} orders)</span>
                  </div>
                </div>
              </div>
            );
          }}
        />
        <Legend 
          wrapperStyle={{ fontSize: '11px', marginTop: '8px' }}
          formatter={(value) => {
            if (value === 'sales') return 'Sales (Customer Buys)';
            if (value === 'buys') return 'Buys (Customer Sells)';
            return value;
          }}
        />
        <Bar dataKey="sales" name="sales" fill="#10B981" radius={[4, 4, 0, 0]} />
        <Bar dataKey="buys" name="buys" fill="#F59E0B" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

// ─── Daily Line Chart Component ───────────────────────────────────────────────

function DailyLineChart({ data }) {
  if (!data || data.length === 0 || data.every(d => d.totalOrders === 0)) {
    return (
      <div className="h-64 flex items-center justify-center text-gray-400 text-sm">
        No order data for the last 30 days
      </div>
    );
  }

  // Format date for display
  const formattedData = data.map(d => ({
    ...d,
    displayDate: new Date(d.date).toLocaleDateString('en-PK', { month: 'short', day: 'numeric' })
  }));

  return (
    <ResponsiveContainer width="100%" height={280}>
      <AreaChart data={formattedData} margin={{ top: 10, right: 30, left: 0, bottom: 5 }}>
        <defs>
          <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#10B981" stopOpacity={0.3} />
            <stop offset="95%" stopColor="#10B981" stopOpacity={0.02} />
          </linearGradient>
          <linearGradient id="buysGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.3} />
            <stop offset="95%" stopColor="#F59E0B" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
        <XAxis 
          dataKey="displayDate" 
          tick={{ fill: "#6B7280", fontSize: 10 }} 
          axisLine={false} 
          tickLine={false}
          interval={Math.floor(formattedData.length / 7)}
        />
        <YAxis tickFormatter={fmtCompact} tick={{ fill: "#6B7280", fontSize: 10 }} axisLine={false} tickLine={false} />
        <Tooltip
          content={({ active, payload, label }) => {
            if (!active || !payload?.length) return null;
            const sales = payload.find(p => p.dataKey === 'sales')?.value || 0;
            const buys = payload.find(p => p.dataKey === 'buys')?.value || 0;
            const salesCount = payload.find(p => p.dataKey === 'salesCount')?.value || 0;
            const buysCount = payload.find(p => p.dataKey === 'buysCount')?.value || 0;
            return (
              <div className="bg-white border border-gray-200 rounded-xl px-4 py-3 shadow-lg text-xs">
                <p className="text-gray-500 mb-2 font-semibold">{label}</p>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span className="text-gray-600">Sales:</span>
                    <span className="font-bold text-emerald-600">PKR {fmt(sales)}</span>
                    <span className="text-gray-400">({salesCount} orders)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    <span className="text-gray-600">Buys:</span>
                    <span className="font-bold text-amber-600">PKR {fmt(buys)}</span>
                    <span className="text-gray-400">({buysCount} orders)</span>
                  </div>
                </div>
              </div>
            );
          }}
        />
        <Area type="monotone" dataKey="sales" name="Sales" stroke="#10B981" strokeWidth={2} fill="url(#salesGrad)" />
        <Area type="monotone" dataKey="buys" name="Buys" stroke="#F59E0B" strokeWidth={2} fill="url(#buysGrad)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}

// ─── Main Analytics component ─────────────────────────────────────────────────

export default function AdminAnalytics() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);
  const intervalRef = useRef(null);

  const fetchAnalytics = useCallback(async (isRefresh = false) => {
    isRefresh ? setRefreshing(true) : setLoading(true);
    setError("");
    try {
      const res = await adminAPI.getAnalytics();
      setAnalytics(res.data);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load analytics");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchAnalytics();
    intervalRef.current = setInterval(() => fetchAnalytics(true), 5 * 60 * 1000);
    return () => clearInterval(intervalRef.current);
  }, [fetchAnalytics]);

  // ── Derived data ──────────────────────────────────────────────────────────

  // Calculate weekly totals for summary cards
  const weeklyTotals = analytics?.weeklyData?.reduce(
    (acc, day) => ({
      weeklySales: (acc.weeklySales || 0) + (day.sales || 0),
      weeklyBuys: (acc.weeklyBuys || 0) + (day.buys || 0),
      weeklySalesCount: (acc.weeklySalesCount || 0) + (day.salesCount || 0),
      weeklyBuysCount: (acc.weeklyBuysCount || 0) + (day.buysCount || 0),
    }),
    {}
  ) || {};

  const monthlyData = (analytics?.monthlyTrend ?? []).map((m) => ({
    month:   MONTH_NAMES[(m._id?.month ?? 1) - 1],
    orders:  m.count    ?? 0,
    revenue: m.revenue  ?? 0,
  }));

  const orderStatusData = analytics ? [
    { name: "Completed",  value: analytics.orders?.completed  ?? 0, color: STATUS_COLORS.completed },
    { name: "Approved",   value: analytics.orders?.approved   ?? 0, color: STATUS_COLORS.approved  },
    { name: "Pending",    value: analytics.orders?.pending    ?? 0, color: STATUS_COLORS.pending   },
    { name: "Rejected",   value: analytics.orders?.rejected   ?? 0, color: STATUS_COLORS.rejected  },
  ].filter(d => d.value > 0) : [];

  const totalOrders = analytics?.orders?.total ?? 0;
  const completedOrders = analytics?.orders?.completed ?? 0;
  const pendingOrders = analytics?.orders?.pending ?? 0;
  const totalRevenue = analytics?.revenue?.totalSales ?? 0;
  const totalPurchases = analytics?.revenue?.totalPurchases ?? 0;
  const salesCount = analytics?.revenue?.salesCount ?? 0;
  const purchasesCount = analytics?.revenue?.purchasesCount ?? 0;
  const totalCustomers = analytics?.customers?.total ?? 0;
  const trustedCustomers = analytics?.customers?.trusted ?? 0;
  const flaggedCustomers = analytics?.customers?.flagged ?? 0;
  const avgSale = salesCount > 0 ? totalRevenue / salesCount : 0;
  const completionRate = pct(completedOrders, totalOrders);
  const shopName = analytics?.shopInfo?.shopName || "Your Shop";

  // ── Loading state ─────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Spinner />
          <p className="text-amber-600 text-sm font-semibold tracking-widest uppercase">Loading analytics…</p>
        </div>
      </div>
    );
  }

  if (error && !analytics) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-8">
        <div className="text-center space-y-4 max-w-sm">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-500 mx-auto">
            <Ico d={ICONS.alert} className="w-7 h-7" />
          </div>
          <p className="text-gray-900 font-black text-lg">Data Unavailable</p>
          <p className="text-gray-500 text-sm">{error}</p>
          <button
            onClick={() => fetchAnalytics()}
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
            <h1 className="text-xl font-black tracking-tight text-gray-900">Analytics</h1>
            <p className="text-xs text-gray-500 mt-0.5">
              {shopName} · {lastUpdated
                ? `Updated ${lastUpdated.toLocaleTimeString("en-PK", { hour: "2-digit", minute: "2-digit" })}`
                : "Live data"} · Auto-refreshes every 5 min
            </p>
          </div>
          <button
            onClick={() => fetchAnalytics(true)}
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
          <SectionHeader title="Key Metrics" sub="Your shop performance snapshot" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Total Revenue"
              value={`PKR ${fmtCompact(totalRevenue)}`}
              sub={`Avg ${fmtCompact(avgSale)}/sale`}
              icon={ICONS.revenue}
              accent="amber"
            />
            <StatCard
              label="Total Orders"
              value={fmt(totalOrders)}
              sub={`${completionRate}% completed`}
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
              value={fmt(pendingOrders)}
              sub="Awaiting action"
              icon={ICONS.alert}
              accent="rose"
            />
            <StatCard
              label="This Week's Sales"
              value={`PKR ${fmtCompact(weeklyTotals.weeklySales || 0)}`}
              sub={`${weeklyTotals.weeklySalesCount || 0} transactions`}
              icon={ICONS.up}
              accent="emerald"
            />
            <StatCard
              label="This Week's Buys"
              value={`PKR ${fmtCompact(weeklyTotals.weeklyBuys || 0)}`}
              sub={`${weeklyTotals.weeklyBuysCount || 0} transactions`}
              icon={ICONS.down}
              accent="amber"
            />
            <StatCard
              label="Total Customers"
              value={fmt(totalCustomers)}
              sub={`${trustedCustomers} trusted · ${flaggedCustomers} flagged`}
              icon={ICONS.users}
              accent="slate"
            />
            <StatCard
              label="Total Purchases"
              value={`PKR ${fmtCompact(totalPurchases)}`}
              sub={`${purchasesCount} transactions`}
              icon={ICONS.shop}
              accent="blue"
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

        {/* ─ Weekly Sales vs Buys Chart ───────────────────────────────────── */}
        <section>
          <Panel>
            <SectionHeader 
              title="Weekly Overview" 
              sub="Sales vs Buys for the last 7 days" 
            />
            <WeeklyBarChart data={analytics?.weeklyData || []} />
          </Panel>
        </section>

        {/* ─ Daily Sales vs Buys Chart (Last 30 Days) ──────────────────────── */}
        <section>
          <Panel>
            <SectionHeader 
              title="Daily Trend" 
              sub="Sales vs Buys for the last 30 days" 
            />
            <DailyLineChart data={analytics?.dailyData || []} />
          </Panel>
        </section>

        {/* ─ Order status donut + Customer breakdown ─────────────────────────── */}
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

          {/* Customer breakdown */}
          <Panel>
            <SectionHeader title="Customer Insights" sub="Your customer base metrics" />
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-4 text-center border border-blue-100">
                  <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center mx-auto mb-2">
                    <Ico d={ICONS.users} className="w-4 h-4 text-blue-600" />
                  </div>
                  <p className="text-2xl font-black text-gray-900">{fmt(totalCustomers)}</p>
                  <p className="text-xs text-gray-500">Total Customers</p>
                </div>
                <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-xl p-4 text-center border border-emerald-100">
                  <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center mx-auto mb-2">
                    <Ico d={ICONS.star} className="w-4 h-4 text-emerald-600" />
                  </div>
                  <p className="text-2xl font-black text-gray-900">{fmt(trustedCustomers)}</p>
                  <p className="text-xs text-gray-500">Trusted Customers</p>
                </div>
                <div className="bg-gradient-to-br from-rose-50 to-pink-50 rounded-xl p-4 text-center border border-rose-100">
                  <div className="w-8 h-8 rounded-lg bg-rose-100 flex items-center justify-center mx-auto mb-2">
                    <Ico d={ICONS.flag} className="w-4 h-4 text-rose-600" />
                  </div>
                  <p className="text-2xl font-black text-gray-900">{fmt(flaggedCustomers)}</p>
                  <p className="text-xs text-gray-500">Flagged Customers</p>
                </div>
                <div className="bg-gradient-to-br from-amber-50 to-yellow-50 rounded-xl p-4 text-center border border-amber-100">
                  <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center mx-auto mb-2">
                    <Ico d={ICONS.shop} className="w-4 h-4 text-amber-600" />
                  </div>
                  <p className="text-2xl font-black text-gray-900">{fmt(salesCount)}</p>
                  <p className="text-xs text-gray-500">Total Sales</p>
                </div>
              </div>
            </div>
          </Panel>
        </section>

        {/* ─ Sales vs Purchases ─────────────────────────────────────────────── */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-gradient-to-br from-amber-50 to-yellow-100 rounded-2xl border border-amber-200 p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-white/80 flex items-center justify-center text-amber-600">
                <Ico d={ICONS.up} className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-black text-amber-600 uppercase tracking-widest">Sales Performance</p>
                <p className="text-2xl font-black text-gray-900">PKR {fmtCompact(totalRevenue)}</p>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500">Transactions</p>
                <p className="text-xl font-bold text-gray-800">{salesCount || 0}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-500">Average Sale</p>
                <p className="text-xl font-bold text-gray-800">
                  PKR {fmt(avgSale)}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-purple-50 to-indigo-100 rounded-2xl border border-purple-200 p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-white/80 flex items-center justify-center text-purple-600">
                <Ico d={ICONS.down} className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-black text-purple-600 uppercase tracking-widest">Purchase Performance</p>
                <p className="text-2xl font-black text-gray-900">PKR {fmtCompact(totalPurchases)}</p>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500">Transactions</p>
                <p className="text-xl font-bold text-gray-800">{purchasesCount || 0}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-500">Average Purchase</p>
                <p className="text-xl font-bold text-gray-800">
                  PKR {fmt(purchasesCount > 0 ? totalPurchases / purchasesCount : 0)}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ─ Recent Orders Table ─────────────────────────────────────────────── */}
        {analytics?.recentOrders?.length > 0 && (
          <section>
            <Panel>
              <SectionHeader title="Recent Orders" sub="Latest 10 transactions" />
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-100">
                    <tr>
                      <th className="text-left px-4 py-3 text-xs font-bold uppercase tracking-widest text-gray-400">Customer</th>
                      <th className="text-left px-4 py-3 text-xs font-bold uppercase tracking-widest text-gray-400">Type</th>
                      <th className="text-left px-4 py-3 text-xs font-bold uppercase tracking-widest text-gray-400">Metal</th>
                      <th className="text-left px-4 py-3 text-xs font-bold uppercase tracking-widest text-gray-400">Amount</th>
                      <th className="text-left px-4 py-3 text-xs font-bold uppercase tracking-widest text-gray-400">Status</th>
                      <th className="text-left px-4 py-3 text-xs font-bold uppercase tracking-widest text-gray-400">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.recentOrders.slice(0, 10).map((order, idx) => (
                      <tr key={order._id} className={`border-b border-gray-50 hover:bg-gray-50/60 transition-colors ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'}`}>
                        <td className="px-4 py-3 font-medium text-gray-900">{order.customerId?.name || '—'}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex px-2 py-0.5 rounded-lg text-xs font-bold ${
                            order.orderType === 'buy' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                          }`}>
                            {order.orderType?.toUpperCase()}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex px-2 py-0.5 rounded-lg text-xs font-bold ${
                            order.metalType === 'gold' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-600'
                          }`}>
                            {order.metalType?.toUpperCase()} {order.carat}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-bold text-amber-600">PKR {fmt(order.totalAmount)}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg text-xs font-bold ${
                            order.status === 'completed' ? 'bg-emerald-100 text-emerald-700' :
                            order.status === 'approved' ? 'bg-blue-100 text-blue-700' :
                            order.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                            'bg-red-100 text-red-600'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${
                              order.status === 'completed' ? 'bg-emerald-500' :
                              order.status === 'approved' ? 'bg-blue-500' :
                              order.status === 'pending' ? 'bg-yellow-500' : 'bg-red-500'
                            }`} />
                            {order.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-400 text-xs">
                          {new Date(order.createdAt).toLocaleDateString('en-PK', { month: 'short', day: 'numeric' })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          </section>
        )}

        {/* ─ Footer note ───────────────────────────────────────────────────── */}
        <div className="text-center pt-4 border-t border-gray-200">
          <p className="text-xs text-gray-400">
            Data from live price feeds · Auto-refreshes every 5 minutes · All amounts in PKR
          </p>
        </div>

      </div>
    </div>
  );
}