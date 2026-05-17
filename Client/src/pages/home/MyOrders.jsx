import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { getMyOrders, getOrderById } from '../../services/customerApi';
import {
  HiOutlineRefresh, HiOutlineEye, HiOutlineX,
  HiOutlineExclamationCircle, HiOutlineShoppingBag,
  HiOutlineCheck, HiOutlineClock, HiOutlineBan,
  HiOutlineCheckCircle, HiOutlineCurrencyDollar
} from 'react-icons/hi';

const fmt = (n) => n != null ? Number(n).toLocaleString('en-PK') : '—';
const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-PK', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';
const fmtDateTime = (d) => d ? new Date(d).toLocaleString('en-PK', { dateStyle: 'medium', timeStyle: 'short' }) : '—';

const STATUS_CFG = {
  pending:   { label: 'Pending',   bg: 'bg-yellow-50',  text: 'text-yellow-700',  border: 'border-yellow-200',  icon: HiOutlineClock },
  approved:  { label: 'Approved',  bg: 'bg-blue-50',    text: 'text-blue-700',    border: 'border-blue-200',    icon: HiOutlineCheckCircle },
  completed: { label: 'Completed', bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', icon: HiOutlineCheck },
  rejected:  { label: 'Rejected',  bg: 'bg-red-50',     text: 'text-red-600',     border: 'border-red-200',     icon: HiOutlineBan },
};

const ORDER_TYPE_CFG = {
  buy:  { label: 'Buy',  bg: 'bg-emerald-50', text: 'text-emerald-700' },
  sell: { label: 'Sell', bg: 'bg-rose-50',    text: 'text-rose-700' },
};

const METAL_CFG = {
  gold:   { label: 'Gold',   bg: 'bg-amber-50', text: 'text-amber-700' },
  silver: { label: 'Silver', bg: 'bg-slate-100', text: 'text-slate-600' },
};

function StatusBadge({ status }) {
  const c = STATUS_CFG[status] || STATUS_CFG.pending;
  const Icon = c.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold border ${c.bg} ${c.text} ${c.border}`}>
      <Icon className="w-3 h-3" /> {c.label}
    </span>
  );
}

function TypeBadge({ type }) {
  const c = ORDER_TYPE_CFG[type] || { label: type, bg: 'bg-gray-50', text: 'text-gray-600' };
  return <span className={`inline-flex px-2.5 py-1 rounded-xl text-xs font-bold ${c.bg} ${c.text}`}>{c.label}</span>;
}

function MetalBadge({ metal, carat }) {
  const c = METAL_CFG[metal] || { label: metal, bg: 'bg-gray-50', text: 'text-gray-600' };
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-semibold ${c.bg} ${c.text}`}>
      {c.label}{carat && <span className="opacity-70"> {carat}</span>}
    </span>
  );
}

// Order Detail Modal
function OrderDetailModal({ order, onClose }) {
  if (!order) return null;
  const shop = order.adminId;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 flex-wrap">
            <TypeBadge type={order.orderType} />
            <StatusBadge status={order.status} />
            <MetalBadge metal={order.metalType} carat={order.carat} />
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-xl hover:bg-gray-100 flex items-center justify-center text-gray-400">
            <HiOutlineX className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Shop */}
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">Shop</p>
            <div className="bg-amber-50 border border-amber-100 rounded-xl p-3">
              <p className="font-bold text-amber-900">{shop?.shopName || '—'}</p>
              <p className="text-xs text-amber-700">{shop?.phoneNumber || '—'}</p>
            </div>
          </div>

          {/* Receipt */}
          {order.receiptNumber && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
              <p className="text-xs font-bold text-amber-700 mb-1">Receipt Number</p>
              <p className="text-sm font-mono font-bold text-amber-800">{order.receiptNumber}</p>
            </div>
          )}

          {/* Order Details */}
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">Order Details</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-gray-50 rounded-xl p-3">
                <p className="text-xs text-gray-500">Quantity</p>
                <p className="font-bold text-gray-900">{order.quantity} {order.unit}</p>
                <p className="text-xs text-gray-400">{Number(order.quantityInTola).toFixed(4)} tola</p>
              </div>
              <div className="bg-gray-50 rounded-xl p-3">
                <p className="text-xs text-gray-500">Total Amount</p>
                <p className="font-bold text-amber-600">PKR {fmt(order.totalAmount)}</p>
                {order.finalizedAmount && (
                  <p className="text-xs text-emerald-600">Final: PKR {fmt(order.finalizedAmount)}</p>
                )}
              </div>
            </div>
          </div>

          {/* Pricing */}
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">Pricing</p>
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between py-1 border-b border-gray-100">
                <span className="text-gray-500">Rate per Tola</span>
                <span className="font-semibold">PKR {fmt(order.finalPricePerTolaPKR)}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="font-bold text-gray-700">Total</span>
                <span className="font-bold text-amber-600">PKR {fmt(order.totalAmount)}</span>
              </div>
            </div>
          </div>

          {/* Timeline */}
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">Timeline</p>
            <div className="text-xs text-gray-500 space-y-1">
              <p>📅 Created: {fmtDateTime(order.createdAt)}</p>
              {order.approvedAt && <p>✅ Approved: {fmtDateTime(order.approvedAt)}</p>}
              {order.paymentTime && <p>💳 Completed: {fmtDateTime(order.paymentTime)}</p>}
            </div>
          </div>

          {/* Rejection reason */}
          {order.status === 'rejected' && order.rejectionReason && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3">
              <p className="text-xs font-bold text-red-700 mb-1">Rejection Reason</p>
              <p className="text-sm text-red-600">{order.rejectionReason}</p>
            </div>
          )}

          {/* Completed */}
          {order.status === 'completed' && order.finalizedAmount && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3">
              <p className="text-xs font-bold text-emerald-700 mb-1">Final Amount</p>
              <p className="text-lg font-black text-emerald-800">PKR {fmt(order.finalizedAmount)}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const navigate = useNavigate();

  const fetchOrders = useCallback(async (isRefresh = false) => {
    setError('');
    isRefresh ? setRefreshing(true) : setLoading(true);
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      const res = await getMyOrders(params);
      setOrders(res.data?.orders || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load orders');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [statusFilter]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  const counts = {
    all: orders.length,
    pending: orders.filter(o => o.status === 'pending').length,
    approved: orders.filter(o => o.status === 'approved').length,
    completed: orders.filter(o => o.status === 'completed').length,
    rejected: orders.filter(o => o.status === 'rejected').length,
  };

  if (loading) return (
    <div className="flex items-center justify-center min-h-96">
      <div className="relative w-12 h-12">
        <div className="absolute inset-0 rounded-full border-2 border-amber-100" />
        <div className="absolute inset-0 rounded-full border-2 border-t-amber-500 animate-spin" />
      </div>
    </div>
  );

  return (
    <div className="bg-[#0a0804] min-h-screen">
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;900&display=swap');`}</style>
      
      {/* Nav */}
      <div className="sticky top-0 z-40 flex items-center gap-4 px-4 sm:px-6 h-14 border-b border-[#c9a84c]/10"
        style={{ background: 'rgba(10,8,4,0.97)', backdropFilter: 'blur(12px)' }}>
        <button onClick={() => navigate('/')} className="flex items-center gap-2 text-sm font-medium text-[#6b6040] hover:text-[#c9a84c] transition-colors">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Home
        </button>
        <div className="flex-1" />
        <span className="text-xs tracking-widest uppercase font-medium text-[#4a3e20]">My Orders</span>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-white" style={{ fontFamily: '"Playfair Display", serif' }}>My Orders</h1>
            <p className="text-sm text-[#6b6040] mt-1">{counts.all} total orders</p>
          </div>
          <button onClick={() => fetchOrders(true)} disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-[#c9a84c]/20 text-sm font-semibold text-[#6b6040] hover:bg-[#c9a84c]/5 transition disabled:opacity-50">
            <HiOutlineRefresh className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="bg-red-50/10 border border-red-500/30 text-red-400 rounded-xl px-4 py-3 text-sm flex items-center gap-2">
            <HiOutlineExclamationCircle className="w-5 h-5" /> {error}
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { key: 'pending', label: 'Pending', count: counts.pending, color: 'text-yellow-400', bg: 'bg-yellow-500/5 border-yellow-500/20' },
            { key: 'approved', label: 'Approved', count: counts.approved, color: 'text-blue-400', bg: 'bg-blue-500/5 border-blue-500/20' },
            { key: 'completed', label: 'Completed', count: counts.completed, color: 'text-emerald-400', bg: 'bg-emerald-500/5 border-emerald-500/20' },
            { key: 'rejected', label: 'Rejected', count: counts.rejected, color: 'text-red-400', bg: 'bg-red-500/5 border-red-500/20' },
          ].map(({ key, label, count, color, bg }) => (
            <button key={key}
              onClick={() => setStatusFilter(statusFilter === key ? '' : key)}
              className={`rounded-xl border px-4 py-3 text-center transition ${statusFilter === key ? bg : 'border-[#c9a84c]/10 hover:bg-[#c9a84c]/5'}`}>
              <p className={`text-2xl font-black ${statusFilter === key ? color : 'text-white'}`}>{count}</p>
              <p className="text-xs font-bold text-[#6b6040] uppercase tracking-widest mt-0.5">{label}</p>
            </button>
          ))}
        </div>

        {/* Orders List */}
        {orders.length === 0 ? (
          <div className="text-center py-16 rounded-2xl border border-[#c9a84c]/10">
            <HiOutlineShoppingBag className="w-12 h-12 text-[#4a3e20] mx-auto mb-3" />
            <p className="font-bold text-[#6b6040] text-lg">No orders yet</p>
            <p className="text-sm text-[#4a3e20] mt-1">Browse shops to place your first order.</p>
            <button onClick={() => navigate('/')}
              className="mt-4 px-6 py-2.5 rounded-xl font-bold text-[#0a0804] text-sm"
              style={{ background: 'linear-gradient(135deg, #c9a84c, #8b6914)' }}>
              Browse Shops
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map(order => (
              <div key={order._id}
                onClick={() => setSelectedOrder(order)}
                className="rounded-xl p-4 cursor-pointer transition hover:scale-[1.01]"
                style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(201,168,76,0.08)' }}>
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div className="flex items-center gap-3">
                    <TypeBadge type={order.orderType} />
                    <MetalBadge metal={order.metalType} carat={order.carat} />
                    <StatusBadge status={order.status} />
                  </div>
                  <p className="text-sm font-bold text-[#c9a84c]">PKR {fmt(order.totalAmount)}</p>
                </div>
                <div className="flex items-center justify-between mt-3 text-xs text-[#4a3e20]">
                  <span>{order.quantity} {order.unit} · {order.adminId?.shopName || 'Shop'}</span>
                  <span>{fmtDate(order.createdAt)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <OrderDetailModal order={selectedOrder} onClose={() => setSelectedOrder(null)} />
    </div>
  );
}