// pages/SuperAdmin_Dashboard/AllOrders.jsx
// Shows ALL orders across every shop in the system (super-admin view)
import { useState, useEffect, useCallback } from 'react';
import * as superAdminAPI from '../../services/superAdminApi';
import {
  HiOutlineRefresh, HiOutlineSearch, HiOutlineEye, HiOutlineCheck,
  HiOutlineX, HiOutlineExclamationCircle, HiOutlineShoppingBag,
  HiOutlineCurrencyDollar, HiOutlineBan, HiOutlineCheckCircle,
  HiOutlineClock, HiOutlineOfficeBuilding,
} from 'react-icons/hi';

const fmt      = (n) => n != null ? Number(n).toLocaleString('en-PK') : '—';
const fmtDate  = (d) => d ? new Date(d).toLocaleDateString('en-PK', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';
const fmtDateTime = (d) => d ? new Date(d).toLocaleString('en-PK', { dateStyle: 'medium', timeStyle: 'short' }) : '—';

const STATUS_CFG = {
  pending:   { label: 'Pending',   bg: 'bg-yellow-50',  text: 'text-yellow-700',  border: 'border-yellow-200',  icon: HiOutlineClock        },
  approved:  { label: 'Approved',  bg: 'bg-blue-50',    text: 'text-blue-700',    border: 'border-blue-200',    icon: HiOutlineCheckCircle  },
  completed: { label: 'Completed', bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', icon: HiOutlineCheck        },
  rejected:  { label: 'Rejected',  bg: 'bg-red-50',     text: 'text-red-600',     border: 'border-red-200',     icon: HiOutlineBan          },
};

const ORDER_TYPE_CFG = {
  buy:  { label: 'Buy',  bg: 'bg-emerald-50', text: 'text-emerald-700' },
  sell: { label: 'Sell', bg: 'bg-rose-50',    text: 'text-rose-700'   },
};

const METAL_CFG = {
  gold:   { label: 'Gold',   bg: 'bg-amber-50',  text: 'text-amber-700' },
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

function Toast({ msg, type, onClose }) {
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(onClose, 4000);
    return () => clearTimeout(t);
  }, [msg, onClose]);
  if (!msg) return null;
  return (
    <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl text-sm font-semibold max-w-sm
      ${type === 'error' ? 'bg-red-600 text-white' : 'bg-emerald-600 text-white'}`}>
      {type === 'error' ? <HiOutlineExclamationCircle className="w-4 h-4" /> : <HiOutlineCheck className="w-4 h-4" />}
      <span className="flex-1">{msg}</span>
      <button onClick={onClose} className="opacity-70 hover:opacity-100 text-lg leading-none">×</button>
    </div>
  );
}

// ── Status Update Modal (Super Admin can update any order status) ──────────────
function StatusUpdateModal({ open, onClose, onConfirm, order, loading }) {
  const [newStatus, setNewStatus] = useState('');
  const [reason,    setReason]    = useState('');

  useEffect(() => { if (open) { setNewStatus(order?.status || ''); setReason(''); } }, [open, order]);

  if (!open) return null;

  const statuses = ['pending', 'approved', 'rejected', 'completed'];

  const handleConfirm = () => {
    if (!newStatus) return;
    onConfirm({ status: newStatus, rejectionReason: reason || undefined });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4">
        <div>
          <p className="font-bold text-gray-900 text-lg">Update Order Status</p>
          <p className="text-sm text-gray-500 mt-1">Order #{order?._id?.slice(-6)}</p>
        </div>
        <div>
          <label className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-2 block">New Status</label>
          <div className="grid grid-cols-2 gap-2">
            {statuses.map((s) => {
              const c = STATUS_CFG[s];
              return (
                <button key={s} onClick={() => setNewStatus(s)}
                  className={`py-2 rounded-xl text-xs font-bold border transition ${newStatus === s ? `${c.bg} ${c.text} ${c.border}` : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}>
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>
        {newStatus === 'rejected' && (
          <div>
            <label className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-1.5 block">Rejection Reason</label>
            <textarea value={reason} onChange={(e) => setReason(e.target.value)}
              placeholder="Enter reason…" rows={3}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-red-400 focus:outline-none resize-none" />
          </div>
        )}
        <div className="flex gap-3 pt-2">
          <button onClick={onClose} className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50">Cancel</button>
          <button onClick={handleConfirm} disabled={loading || !newStatus || newStatus === order?.status}
            className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white bg-amber-500 hover:bg-amber-600 disabled:opacity-60">
            {loading ? 'Updating…' : 'Update Status'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Order Detail Modal ─────────────────────────────────────────────────────────
function OrderDetailModal({ order, onClose, onUpdateStatus, processing }) {
  const [showStatusModal, setShowStatusModal] = useState(false);
  if (!order) return null;

  const customer = order.customerId;
  const shop     = order.adminId;

  return (
    <>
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
              <div className="bg-amber-50 border border-amber-100 rounded-xl p-3 flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center">
                  <HiOutlineOfficeBuilding className="w-4 h-4 text-amber-600" />
                </div>
                <div>
                  <p className="font-bold text-amber-900">{shop?.shopName || 'Super Admin Shop'}</p>
                  <p className="text-xs text-amber-700">{shop?.phoneNumber || '—'}</p>
                </div>
              </div>
            </div>

            {/* Customer */}
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">Customer</p>
              <div className="bg-gray-50 rounded-xl p-3 space-y-1">
                <p className="font-bold text-gray-900">{customer?.name || '—'}</p>
                <p className="text-sm text-gray-600">{customer?.email || '—'}</p>
                <p className="text-sm text-gray-600">{customer?.phoneNumber || '—'}</p>
              </div>
            </div>

            {/* Receipt */}
            {order.receiptNumber && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
                <p className="text-xs font-bold text-amber-700 mb-1">Receipt Number</p>
                <p className="text-sm font-mono font-bold text-amber-800">{order.receiptNumber}</p>
              </div>
            )}

            {/* Details */}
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
                  {order.finalizedAmount && order.finalizedAmount !== order.totalAmount && (
                    <p className="text-xs text-emerald-600">Final: PKR {fmt(order.finalizedAmount)}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Pricing breakdown */}
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">Pricing</p>
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between py-1 border-b border-gray-100">
                  <span className="text-gray-500">Base / Tola</span>
                  <span className="font-semibold">PKR {fmt(order.basePricePerTolaPKR)}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-gray-100">
                  <span className="text-gray-500">Markup</span>
                  <span className={`font-semibold ${order.adminDiffPKR > 0 ? 'text-emerald-600' : order.adminDiffPKR < 0 ? 'text-red-500' : ''}`}>
                    {order.adminDiffPKR > 0 ? '+' : ''}{fmt(order.adminDiffPKR)}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="font-bold text-gray-700">Final / Tola</span>
                  <span className="font-bold text-amber-600">PKR {fmt(order.finalPricePerTolaPKR)}</span>
                </div>
              </div>
            </div>

            {/* Timeline */}
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">Timeline</p>
              <div className="text-xs text-gray-500 space-y-1">
                <p>📅 Created: {fmtDateTime(order.createdAt)}</p>
                {order.approvedAt  && <p>✅ Approved: {fmtDateTime(order.approvedAt)}</p>}
                {order.paymentTime && <p>💳 Completed: {fmtDateTime(order.paymentTime)}</p>}
              </div>
            </div>

            {order.status === 'rejected' && order.rejectionReason && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-3">
                <p className="text-xs font-bold text-red-700 mb-1">Rejection Reason</p>
                <p className="text-sm text-red-600">{order.rejectionReason}</p>
              </div>
            )}

            {order.status === 'completed' && order.finalizedAmount != null && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                <p className="text-xs font-bold text-emerald-700 mb-1">Final Amount</p>
                <p className="text-lg font-black text-emerald-800">PKR {fmt(order.finalizedAmount)}</p>
              </div>
            )}

            {/* SA can update any order status */}
            <div className="border-t border-gray-100 pt-4">
              <button onClick={() => setShowStatusModal(true)} disabled={processing}
                className="w-full py-2.5 rounded-xl bg-gray-900 hover:bg-gray-800 text-white font-bold text-sm disabled:opacity-60 flex items-center justify-center gap-2">
                Update Order Status
              </button>
            </div>
          </div>
        </div>
      </div>

      <StatusUpdateModal
        open={showStatusModal}
        onClose={() => setShowStatusModal(false)}
        onConfirm={async (payload) => { await onUpdateStatus(order._id, payload); setShowStatusModal(false); }}
        order={order}
        loading={processing}
      />
    </>
  );
}

// ── Main ───────────────────────────────────────────────────────────────────────
export default function AllOrders() {
  const [orders,        setOrders]        = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [refreshing,    setRefreshing]    = useState(false);
  const [error,         setError]         = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [processing,    setProcessing]    = useState(false);
  const [statusFilter,  setStatusFilter]  = useState('');
  const [typeFilter,    setTypeFilter]    = useState('');
  const [search,        setSearch]        = useState('');
  const [toast,         setToast]         = useState({ msg: '', type: 'success' });

  const showToast = (msg, type = 'success') => setToast({ msg, type });

  const fetchOrders = useCallback(async (isRefresh = false) => {
    setError('');
    isRefresh ? setRefreshing(true) : setLoading(true);
    try {
      const params = {};
      if (statusFilter) params.status    = statusFilter;
      if (typeFilter)   params.orderType = typeFilter;
      // Calls GET /api/super-admin/all-orders
      const res = await superAdminAPI.getAllOrders(params);
      setOrders(res.data?.orders || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load orders');
    } finally {
      setLoading(false); setRefreshing(false);
    }
  }, [statusFilter, typeFilter]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  const handleUpdateStatus = async (orderId, payload) => {
    setProcessing(true);
    try {
      await superAdminAPI.updateOrderStatus(orderId, payload);
      showToast('Order status updated');
      await fetchOrders(true);
      setSelectedOrder(null);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update order', 'error');
    } finally {
      setProcessing(false);
    }
  };

  const filtered = orders.filter((o) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      o.customerId?.name?.toLowerCase().includes(q) ||
      o.customerId?.phoneNumber?.includes(q) ||
      o.adminId?.shopName?.toLowerCase().includes(q) ||
      o.receiptNumber?.toLowerCase().includes(q)
    );
  });

  const counts = {
    pending:   orders.filter((o) => o.status === 'pending').length,
    approved:  orders.filter((o) => o.status === 'approved').length,
    completed: orders.filter((o) => o.status === 'completed').length,
    rejected:  orders.filter((o) => o.status === 'rejected').length,
  };

  const totalRevenue = orders
    .filter((o) => o.status === 'completed')
    .reduce((s, o) => s + (o.finalizedAmount || o.totalAmount || 0), 0);

  if (loading) return (
    <div className="flex items-center justify-center min-h-96">
      <div className="relative w-12 h-12">
        <div className="absolute inset-0 rounded-full border-2 border-amber-100" />
        <div className="absolute inset-0 rounded-full border-2 border-t-amber-500 animate-spin" />
      </div>
    </div>
  );

  return (
    <div className="space-y-6 pb-12 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900">All System Orders</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Every order across all shops · {orders.length} total · PKR {fmt(totalRevenue)} revenue
          </p>
        </div>
        <button onClick={() => fetchOrders(true)} disabled={refreshing}
          className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-sm font-semibold text-gray-700 shadow-sm transition disabled:opacity-50">
          <HiOutlineRefresh className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm font-semibold flex items-center gap-2">
          <HiOutlineExclamationCircle className="w-5 h-5" /> {error}
        </div>
      )}

      {/* Stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { key: 'pending',   label: 'Pending',   count: counts.pending,   color: 'text-yellow-700',  bg: 'bg-yellow-50 border-yellow-200'   },
          { key: 'approved',  label: 'Approved',  count: counts.approved,  color: 'text-blue-700',    bg: 'bg-blue-50 border-blue-200'       },
          { key: 'completed', label: 'Completed', count: counts.completed, color: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-200'  },
          { key: 'rejected',  label: 'Rejected',  count: counts.rejected,  color: 'text-red-700',     bg: 'bg-red-50 border-red-200'         },
        ].map(({ key, label, count, color, bg }) => (
          <button key={key}
            onClick={() => setStatusFilter(statusFilter === key ? '' : key)}
            className={`rounded-2xl border px-4 py-3 text-center transition ${statusFilter === key ? bg : 'bg-white border-gray-100 hover:bg-gray-50'}`}>
            <p className={`text-2xl font-black ${statusFilter === key ? color : 'text-gray-900'}`}>{count}</p>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-0.5">{label}</p>
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <HiOutlineSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by customer, shop, or receipt…"
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-400" />
        </div>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}
          className="px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-amber-400">
          <option value="">All Types</option>
          <option value="buy">Buy Orders</option>
          <option value="sell">Sell Orders</option>
        </select>
        {(statusFilter || typeFilter || search) && (
          <button onClick={() => { setStatusFilter(''); setTypeFilter(''); setSearch(''); }}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-semibold text-gray-500 hover:bg-gray-50">
            <HiOutlineX className="w-3.5 h-3.5" /> Clear
          </button>
        )}
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
          <HiOutlineShoppingBag className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="font-bold text-gray-600 text-lg">No orders found</p>
          <p className="text-sm text-gray-400 mt-1">
            {orders.length === 0 ? 'No orders in the system yet.' : 'Try adjusting your filters.'}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  {['Order', 'Customer', 'Shop', 'Quantity', 'Amount', 'Status', 'Date', 'Actions'].map((h) => (
                    <th key={h} className="text-left px-5 py-3.5 text-xs font-bold uppercase tracking-widest text-gray-400">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((order, idx) => (
                  <tr key={order._id} className={`hover:bg-gray-50/60 transition-colors ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'}`}>
                    <td className="px-5 py-4">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                          <TypeBadge type={order.orderType} />
                          <MetalBadge metal={order.metalType} carat={order.carat} />
                        </div>
                        {order.receiptNumber && <span className="text-[10px] text-gray-400 font-mono">#{order.receiptNumber.slice(-8)}</span>}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-sm font-bold text-gray-900">{order.customerId?.name || '—'}</p>
                      <p className="text-xs text-gray-400">{order.customerId?.phoneNumber || '—'}</p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-sm font-semibold text-gray-700">{order.adminId?.shopName || 'Super Admin'}</p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-sm font-semibold text-gray-700">{order.quantity} {order.unit}</p>
                      <p className="text-xs text-gray-400">{Number(order.quantityInTola).toFixed(2)} tola</p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-sm font-black text-amber-700">PKR {fmt(order.totalAmount)}</p>
                      {order.finalizedAmount && order.finalizedAmount !== order.totalAmount && (
                        <p className="text-xs text-emerald-600">Final: PKR {fmt(order.finalizedAmount)}</p>
                      )}
                    </td>
                    <td className="px-5 py-4"><StatusBadge status={order.status} /></td>
                    <td className="px-5 py-4 text-xs text-gray-400">{fmtDate(order.createdAt)}</td>
                    <td className="px-5 py-4">
                      <button onClick={() => setSelectedOrder(order)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-50 hover:bg-amber-50 hover:text-amber-700 text-gray-500 text-xs font-bold transition">
                        <HiOutlineEye className="w-3.5 h-3.5" /> View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-5 py-3 border-t border-gray-100 bg-gray-50/50">
            <p className="text-xs text-gray-400">Showing {filtered.length} of {orders.length} orders</p>
          </div>
        </div>
      )}

      <OrderDetailModal
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        onUpdateStatus={handleUpdateStatus}
        processing={processing}
      />
      <Toast msg={toast.msg} type={toast.type} onClose={() => setToast({ msg: '', type: 'success' })} />
    </div>
  );
}