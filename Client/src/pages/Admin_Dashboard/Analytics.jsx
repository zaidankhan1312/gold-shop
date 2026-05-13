// frontend/src/pages/Admin_Dashboard/Analytics.jsx
import { useState, useEffect, useCallback } from 'react';
import * as adminAPI from '../../services/adminApi';
import {
  HiOutlineRefresh,
  HiOutlineChartBar,
  HiOutlineShoppingBag,
  HiOutlineUsers,
  HiOutlineCurrencyDollar,
  HiOutlineTrendingUp,
  HiOutlineTrendingDown,
  HiOutlineCalendar,
  HiOutlineCheckCircle,
  HiOutlineClock,
  HiOutlineXCircle,
  HiOutlineStar,
  HiOutlineUserGroup
} from 'react-icons/hi';
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';

// ─── Helpers ──────────────────────────────────────────────────────────────────
const fmt = (n) => n != null ? n.toLocaleString('en-PK') : '—';
const fmtCompact = (n) => {
  if (n == null || isNaN(n)) return '—';
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (Math.abs(n) >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
};
const pct = (a, b) => (b ? ((a / b) * 100).toFixed(1) : '0');

// ─── Colors ───────────────────────────────────────────────────────────────────
const STATUS_COLORS = {
  completed: '#10B981',
  approved: '#3B82F6',
  pending: '#F59E0B',
  rejected: '#EF4444',
};

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// ─── Spinner ──────────────────────────────────────────────────────────────────
function Spinner() {
  return (
    <div className="flex items-center justify-center min-h-96">
      <div className="relative w-12 h-12">
        <div className="absolute inset-0 rounded-full border-2 border-amber-100" />
        <div className="absolute inset-0 rounded-full border-2 border-t-amber-500 animate-spin" />
        <div className="absolute inset-3 rounded-full border border-amber-200/50" />
      </div>
    </div>
  );
}

// ─── Stat Card ────────────────────────────────────────────────────────────────
function StatCard({ label, value, sub, icon: Icon, color, trend, delay = 0 }) {
  return (
    <div
      className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-0.5"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start justify-between mb-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
          <Icon className="w-5 h-5" />
        </div>
        {trend != null && (
          <span className={`flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-lg
            ${trend >= 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
            {trend >= 0 ? <HiOutlineTrendingUp className="w-3 h-3" /> : <HiOutlineTrendingDown className="w-3 h-3" />}
            {Math.abs(trend)}%
          </span>
        )}
      </div>
      <p className="text-2xl font-black text-gray-900 tracking-tight">{value}</p>
      <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mt-1">{label}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  );
}

// ─── Chart Tooltip ────────────────────────────────────────────────────────────
function ChartTooltip({ active, payload, label, prefix = '', suffix = '' }) {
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

// ─── Section Header ───────────────────────────────────────────────────────────
function SectionHeader({ title, sub }) {
  return (
    <div className="mb-5">
      <h2 className="text-base font-black text-gray-900 tracking-tight">{title}</h2>
      {sub && <p className="text-xs text-gray-500 mt-0.5">{sub}</p>}
    </div>
  );
}

export default function AdminAnalytics() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchAnalytics = useCallback(async (isRefresh = false) => {
    setError('');
    isRefresh ? setRefreshing(true) : setLoading(true);
    try {
      const res = await adminAPI.getAnalytics();
      setAnalytics(res.data);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load analytics');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchAnalytics(); }, [fetchAnalytics]);

  if (loading) return <Spinner />;

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-96 gap-4 text-center">
        <div className="w-16 h-16 rounded-3xl bg-red-50 flex items-center justify-center text-red-400">
          <HiOutlineChartBar className="w-8 h-8" />
        </div>
        <div>
          <p className="font-black text-gray-900 text-lg">Unable to load analytics</p>
          <p className="text-sm text-gray-500 mt-1">{error}</p>
        </div>
        <button onClick={() => fetchAnalytics()} className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-sm font-bold rounded-xl transition">
          Try Again
        </button>
      </div>
    );
  }

  const data = analytics || {};
  const customers = data.customers || {};
  const orders = data.orders || {};
  const revenue = data.revenue || {};
  const shopInfo = data.shopInfo || {};
  const monthlyTrend = data.monthlyTrend || [];

  // Prepare monthly data for charts
  const monthlyData = monthlyTrend.map((m) => ({
    month: MONTH_NAMES[(m._id?.month || 1) - 1],
    orders: m.count || 0,
    revenue: m.revenue || 0,
  }));

  // Order status pie data
  const orderStatusData = [
    { name: 'Completed', value: orders.completed || 0, color: STATUS_COLORS.completed },
    { name: 'Approved', value: orders.approved || 0, color: STATUS_COLORS.approved },
    { name: 'Pending', value: orders.pending || 0, color: STATUS_COLORS.pending },
    { name: 'Rejected', value: orders.rejected || 0, color: STATUS_COLORS.rejected },
  ].filter(d => d.value > 0);

  const totalOrders = (orders.pending || 0) + (orders.approved || 0) + (orders.completed || 0) + (orders.rejected || 0);
  const completionRate = pct(orders.completed, totalOrders);
  const approvalRate = pct(orders.approved, totalOrders);
  const totalRevenue = revenue.totalSales || 0;
  const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">Analytics</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Your shop performance metrics
            {lastUpdated && (
              <span className="ml-2 text-xs text-gray-400">
                · Updated {lastUpdated.toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
          </p>
        </div>
        <button
          onClick={() => fetchAnalytics(true)}
          disabled={refreshing}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-sm font-semibold text-gray-700 shadow-sm transition disabled:opacity-50"
        >
          <HiOutlineRefresh className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {/* Quick Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Revenue"
          value={`PKR ${fmtCompact(totalRevenue)}`}
          sub={`Avg ${fmtCompact(avgOrderValue)}/order`}
          icon={HiOutlineCurrencyDollar}
          color="bg-amber-50 text-amber-600"
          delay={0}
        />
        <StatCard
          label="Total Orders"
          value={fmt(totalOrders)}
          sub={`${completionRate}% completed`}
          icon={HiOutlineShoppingBag}
          color="bg-blue-50 text-blue-600"
          delay={50}
        />
        <StatCard
          label="Completion Rate"
          value={`${completionRate}%`}
          sub={`${orders.approved || 0} approved`}
          icon={HiOutlineCheckCircle}
          color="bg-emerald-50 text-emerald-600"
          delay={100}
        />
        <StatCard
          label="Total Customers"
          value={fmt(customers.total)}
          sub={`${customers.trusted || 0} trusted`}
          icon={HiOutlineUsers}
          color="bg-purple-50 text-purple-600"
          delay={150}
        />
      </div>

      {/* Revenue & Orders Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Revenue Trend */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <SectionHeader
            title="Revenue Trend"
            sub={`Last ${monthlyData.length} months · PKR`}
          />
          {monthlyData.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-gray-400 text-sm">No data available</div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={monthlyData} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#F59E0B" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="month" tick={{ fill: '#6B7280', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={fmtCompact} tick={{ fill: '#6B7280', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip prefix="PKR " />} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue"
                  stroke="#F59E0B"
                  strokeWidth={2}
                  fill="url(#revenueGradient)"
                  dot={{ r: 3, fill: '#F59E0B', stroke: '#F59E0B' }}
                  activeDot={{ r: 5, fill: '#FBBF24' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Orders Trend */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <SectionHeader
            title="Order Volume"
            sub={`Last ${monthlyData.length} months`}
          />
          {monthlyData.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-gray-400 text-sm">No data available</div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={monthlyData} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="month" tick={{ fill: '#6B7280', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#6B7280', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip suffix=" orders" />} />
                <Bar dataKey="orders" name="Orders" fill="#6366F1" radius={[4, 4, 0, 0]}>
                  {monthlyData.map((_, i) => (
                    <Cell key={i} fill={i === monthlyData.length - 1 ? '#818CF8' : '#6366F1'} opacity={0.8 + (i / monthlyData.length) * 0.2} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Order Status & Customer Breakdown */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Order Status Pie Chart */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <SectionHeader title="Order Status Breakdown" sub="Distribution by current status" />
          {orderStatusData.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-gray-400 text-sm">No order data</div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center gap-6">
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
        </div>

        {/* Customer Stats */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <SectionHeader title="Customer Insights" sub="Your customer base metrics" />
          <div className="space-y-6">
            {/* Customer stats grid */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-gray-50 rounded-xl p-4 text-center">
                <HiOutlineUserGroup className="w-6 h-6 text-amber-500 mx-auto mb-2" />
                <p className="text-2xl font-black text-gray-900">{fmt(customers.total)}</p>
                <p className="text-xs text-gray-500">Total Customers</p>
              </div>
              <div className="bg-gray-50 rounded-xl p-4 text-center">
                <HiOutlineStar className="w-6 h-6 text-emerald-500 mx-auto mb-2" />
                <p className="text-2xl font-black text-gray-900">{fmt(customers.trusted)}</p>
                <p className="text-xs text-gray-500">Trusted Customers</p>
              </div>
            </div>

            {/* Customer status breakdown */}
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Customer Status</p>
              <div className="space-y-2">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-gray-600">Approved</span>
                    <span className="font-semibold text-gray-900">{fmt(customers.approved || 0)}</span>
                  </div>
                  <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${(customers.approved || 0) / (customers.total || 1) * 100}%` }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-gray-600">Pending</span>
                    <span className="font-semibold text-gray-900">{fmt(customers.pending || 0)}</span>
                  </div>
                  <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-yellow-500 rounded-full" style={{ width: `${(customers.pending || 0) / (customers.total || 1) * 100}%` }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-gray-600">Flagged</span>
                    <span className="font-semibold text-gray-900">{fmt(customers.flagged || 0)}</span>
                  </div>
                  <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-red-500 rounded-full" style={{ width: `${(customers.flagged || 0) / (customers.total || 1) * 100}%` }} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sales vs Purchases */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-gradient-to-br from-amber-50 to-yellow-100 rounded-2xl border border-amber-200 p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-white/80 flex items-center justify-center text-amber-600">
              <HiOutlineTrendingUp className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-black text-amber-600 uppercase tracking-widest">Sales Performance</p>
              <p className="text-2xl font-black text-gray-900">PKR {fmt(shopInfo.totalSales)}</p>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500">Transactions</p>
              <p className="text-xl font-bold text-gray-800">{shopInfo.salesCount || 0}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-500">Average Sale</p>
              <p className="text-xl font-bold text-gray-800">
                PKR {fmt(shopInfo.salesCount > 0 ? (shopInfo.totalSales / shopInfo.salesCount) : 0)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-50 to-indigo-100 rounded-2xl border border-purple-200 p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-white/80 flex items-center justify-center text-purple-600">
              <HiOutlineTrendingDown className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-black text-purple-600 uppercase tracking-widest">Purchase Performance</p>
              <p className="text-2xl font-black text-gray-900">PKR {fmt(shopInfo.totalPurchases)}</p>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500">Transactions</p>
              <p className="text-xl font-bold text-gray-800">{shopInfo.purchasesCount || 0}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-500">Average Purchase</p>
              <p className="text-xl font-bold text-gray-800">
                PKR {fmt(shopInfo.purchasesCount > 0 ? (shopInfo.totalPurchases / shopInfo.purchasesCount) : 0)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Orders Table */}
      {data.recentOrders?.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="text-sm font-bold text-gray-900">Recent Orders</h3>
            <HiOutlineCalendar className="w-4 h-4 text-gray-400" />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="text-left px-5 py-3.5 text-xs font-bold uppercase tracking-widest text-gray-400">Customer</th>
                  <th className="text-left px-5 py-3.5 text-xs font-bold uppercase tracking-widest text-gray-400">Type</th>
                  <th className="text-left px-5 py-3.5 text-xs font-bold uppercase tracking-widest text-gray-400">Metal</th>
                  <th className="text-left px-5 py-3.5 text-xs font-bold uppercase tracking-widest text-gray-400">Amount</th>
                  <th className="text-left px-5 py-3.5 text-xs font-bold uppercase tracking-widest text-gray-400">Status</th>
                  <th className="text-left px-5 py-3.5 text-xs font-bold uppercase tracking-widest text-gray-400">Date</th>
                </tr>
              </thead>
              <tbody>
                {data.recentOrders.slice(0, 8).map((order, idx) => (
                  <tr key={order._id} className={`border-b border-gray-50 hover:bg-gray-50/60 transition-colors ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'}`}>
                    <td className="px-5 py-3 font-medium text-gray-900">{order.customerId?.name || '—'}</td>
                    <td className="px-5 py-3">
                      <span className={`inline-flex px-2 py-0.5 rounded-lg text-xs font-bold ${
                        order.orderType === 'buy' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                      }`}>
                        {order.orderType?.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`inline-flex px-2 py-0.5 rounded-lg text-xs font-bold ${
                        order.metalType === 'gold' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {order.metalType?.toUpperCase()} {order.carat}
                      </span>
                    </td>
                    <td className="px-5 py-3 font-bold text-amber-600">PKR {fmt(order.totalAmount)}</td>
                    <td className="px-5 py-3">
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
                    <td className="px-5 py-3 text-gray-400 text-xs">
                      {new Date(order.createdAt).toLocaleDateString('en-PK', { month: 'short', day: 'numeric' })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Footer Note */}
      <div className="text-center pt-4 border-t border-gray-200">
        <p className="text-xs text-gray-400">
          Data refreshes every 5 minutes · All amounts in PKR
        </p>
      </div>
    </div>
  );
}