// frontend/src/pages/Admin_Dashboard/Orders.jsx
import { useState, useEffect, useCallback } from 'react';
import * as adminAPI from '../../services/adminApi';
import {
  HiOutlineRefresh, HiOutlineSearch, HiOutlineEye, HiOutlineCheck,
  HiOutlineX, HiOutlineExclamationCircle, HiOutlineShoppingBag,
  HiOutlineFilter, HiOutlineDownload, HiOutlineCurrencyDollar,
  HiOutlineBan, HiOutlineCheckCircle, HiOutlineClock, HiOutlineTrash
} from 'react-icons/hi';

const fmt = (n) => n != null ? Number(n).toLocaleString('en-PK') : '—';
const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-PK', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';
const fmtDateTime = (d) => d ? new Date(d).toLocaleString('en-PK', { dateStyle: 'medium', timeStyle: 'short' }) : '—';

const STATUS_CFG = {
  pending:   { label: 'Pending',   bg: 'bg-yellow-50',  text: 'text-yellow-700',  border: 'border-yellow-200',  dot: 'bg-yellow-400', icon: HiOutlineClock },
  approved:  { label: 'Approved',  bg: 'bg-blue-50',    text: 'text-blue-700',    border: 'border-blue-200',    dot: 'bg-blue-400',   icon: HiOutlineCheckCircle },
  completed: { label: 'Completed', bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', dot: 'bg-emerald-400', icon: HiOutlineCheck },
  rejected:  { label: 'Rejected',  bg: 'bg-red-50',     text: 'text-red-600',     border: 'border-red-200',     dot: 'bg-red-400',    icon: HiOutlineBan },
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
      <Icon className="w-3 h-3" />
      {c.label}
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
      {c.label} {carat && <span className="opacity-70">{carat}</span>}
    </span>
  );
}

// Toast Component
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

// Delete Confirmation Modal
function DeleteConfirmModal({ open, onClose, onConfirm, order, loading }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4">
        <div className="text-center">
          <div className="w-12 h-12 rounded-2xl bg-red-50 flex items-center justify-center mx-auto mb-3">
            <HiOutlineTrash className="w-6 h-6 text-red-500" />
          </div>
          <p className="font-bold text-gray-900 text-lg">Delete Order?</p>
          <p className="text-sm text-gray-500 mt-1">
            Are you sure you want to delete order #{order?._id?.slice(-6)}? This action cannot be undone.
          </p>
        </div>
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50">
            Cancel
          </button>
          <button onClick={onConfirm} disabled={loading}
            className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white bg-red-500 hover:bg-red-600 disabled:opacity-60">
            {loading ? 'Deleting...' : 'Delete Order'}
          </button>
        </div>
      </div>
    </div>
  );
}

// Status Change Confirmation Modal
function StatusChangeModal({ open, onClose, onConfirm, order, newStatus, loading }) {
  const [reason, setReason] = useState('');
  const [finalizedAmount, setFinalizedAmount] = useState('');
  const [paymentReceived, setPaymentReceived] = useState(true);

  useEffect(() => {
    if (order && open) {
      setFinalizedAmount(order.totalAmount?.toString() || '');
    }
  }, [order, open]);

  if (!open) return null;

  const getModalContent = () => {
    switch (newStatus) {
      case 'approved':
        return {
          title: 'Approve Order',
          message: `Are you sure you want to approve this order? The customer will be notified.`,
          icon: <HiOutlineCheckCircle className="w-12 h-12 text-emerald-500" />,
          buttonText: 'Approve Order',
          buttonColor: 'bg-emerald-500 hover:bg-emerald-600',
          showReason: false,
          showAmount: false,
        };
      case 'rejected':
        return {
          title: 'Reject Order',
          message: `Please provide a reason for rejecting this order.`,
          icon: <HiOutlineBan className="w-12 h-12 text-red-500" />,
          buttonText: 'Reject Order',
          buttonColor: 'bg-red-500 hover:bg-red-600',
          showReason: true,
          showAmount: false,
        };
      case 'completed':
        return {
          title: 'Complete Transaction',
          message: `Finalize the order details.`,
          icon: <HiOutlineCurrencyDollar className="w-12 h-12 text-amber-500" />,
          buttonText: 'Complete Transaction',
          buttonColor: 'bg-amber-500 hover:bg-amber-600',
          showReason: false,
          showAmount: true,
        };
      default:
        return {
          title: 'Update Status',
          message: `Are you sure you want to update this order status?`,
          icon: <HiOutlineCheck className="w-12 h-12 text-blue-500" />,
          buttonText: 'Update',
          buttonColor: 'bg-blue-500 hover:bg-blue-600',
          showReason: false,
          showAmount: false,
        };
    }
  };

  const content = getModalContent();

  const handleConfirm = () => {
    if (newStatus === 'rejected' && !reason.trim()) {
      alert('Please provide a reason for rejection');
      return;
    }
    if (newStatus === 'completed') {
      const amount = parseFloat(finalizedAmount);
      if (isNaN(amount) || amount <= 0) {
        alert('Please enter a valid finalized amount');
        return;
      }
      onConfirm({ paymentReceived, finalizedAmount: amount });
    } else if (newStatus === 'rejected') {
      onConfirm(reason);
    } else {
      onConfirm();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4">
        <div className="text-center">
          <div className="flex justify-center mb-3">{content.icon}</div>
          <p className="font-bold text-gray-900 text-lg">{content.title}</p>
          <p className="text-sm text-gray-500 mt-1">{content.message}</p>
        </div>

        {content.showReason && (
          <div>
            <label className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-1.5 block">Rejection Reason</label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Enter reason for rejection..."
              rows={3}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-red-400 focus:outline-none resize-none"
            />
          </div>
        )}

        {content.showAmount && (
          <>
            <div>
              <label className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-1.5 block">Finalized Amount (PKR)</label>
              <input
                type="number"
                value={finalizedAmount}
                onChange={(e) => setFinalizedAmount(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-amber-400 focus:outline-none"
                placeholder="Enter final amount"
              />
              <p className="text-xs text-gray-400 mt-1">Original total: PKR {fmt(order?.totalAmount)}</p>
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-2 block">Payment Status</label>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setPaymentReceived(true)}
                  className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition ${
                    paymentReceived ? 'bg-emerald-500 text-white' : 'border border-gray-200 text-gray-600'
                  }`}
                >
                  Payment Received
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentReceived(false)}
                  className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition ${
                    !paymentReceived ? 'bg-yellow-500 text-white' : 'border border-gray-200 text-gray-600'
                  }`}
                >
                  Pending
                </button>
              </div>
            </div>
          </>
        )}

        <div className="flex gap-3 pt-2">
          <button onClick={onClose} className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50">
            Cancel
          </button>
          <button onClick={handleConfirm} disabled={loading}
            className={`flex-1 py-2.5 rounded-xl text-sm font-bold text-white transition disabled:opacity-60 ${content.buttonColor}`}>
            {loading ? 'Processing...' : content.buttonText}
          </button>
        </div>
      </div>
    </div>
  );
}

// Order Detail Modal
function OrderDetailModal({ order, onClose, onStatusChange, onDelete, processing, deleting }) {
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState(null);
  
  if (!order) return null;
  const customer = order.customerId;
  
  const handleStatusClick = (status) => {
    setSelectedStatus(status);
    setShowStatusModal(true);
  };

  const handleStatusConfirm = async (data) => {
    await onStatusChange(order, selectedStatus, data);
    setShowStatusModal(false);
    setSelectedStatus(null);
  };

  const handleDeleteClick = () => {
    setShowDeleteModal(true);
  };

  const handleDeleteConfirm = async () => {
    await onDelete(order._id);
    setShowDeleteModal(false);
  };

  const getAvailableActions = () => {
    switch (order.status) {
      case 'pending':
        return (
          <div className="flex gap-3">
            <button
              onClick={() => handleStatusClick('approved')}
              disabled={processing}
              className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-sm disabled:opacity-60 transition flex items-center justify-center gap-2"
            >
              <HiOutlineCheckCircle className="w-4 h-4" />
              Approve Order
            </button>
            <button
              onClick={() => handleStatusClick('rejected')}
              disabled={processing}
              className="flex-1 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white font-bold text-sm disabled:opacity-60 transition flex items-center justify-center gap-2"
            >
              <HiOutlineBan className="w-4 h-4" />
              Reject Order
            </button>
          </div>
        );
      case 'approved':
        return (
          <button
            onClick={() => handleStatusClick('completed')}
            disabled={processing}
            className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm disabled:opacity-60 transition flex items-center justify-center gap-2"
          >
            <HiOutlineCurrencyDollar className="w-4 h-4" />
            Complete Transaction
          </button>
        );
      default:
        return null;
    }
  };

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
            <div className="flex items-center gap-2">
              <button
                onClick={handleDeleteClick}
                disabled={deleting}
                className="w-8 h-8 rounded-xl hover:bg-red-50 hover:text-red-600 flex items-center justify-center text-gray-400 transition"
                title="Delete Order"
              >
                <HiOutlineTrash className="w-4 h-4" />
              </button>
              <button onClick={onClose} className="w-8 h-8 rounded-xl hover:bg-gray-100 flex items-center justify-center text-gray-400">
                <HiOutlineX className="w-5 h-5" />
              </button>
            </div>
          </div>
          
          <div className="p-6 space-y-5">
            {/* Customer */}
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">Customer</p>
              <div className="bg-gray-50 rounded-xl p-3 space-y-1">
                <p className="font-bold text-gray-900">{customer?.name || '—'}</p>
                <p className="text-sm text-gray-600">{customer?.email || '—'}</p>
                <p className="text-sm text-gray-600">{customer?.phoneNumber || '—'}</p>
                {customer?.isTrusted && (
                  <span className="inline-flex text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-lg">Trusted Customer</span>
                )}
              </div>
            </div>

            {/* Receipt Number */}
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
                  <p className="text-xs text-gray-400">{Number(order.quantityInTola).toFixed(4)} tola · {Number(order.quantityInGram).toFixed(2)} g</p>
                </div>
                <div className="bg-gray-50 rounded-xl p-3">
                  <p className="text-xs text-gray-500">Total Amount</p>
                  <p className="font-bold text-amber-600">PKR {fmt(order.totalAmount)}</p>
                  <p className="text-xs text-gray-400">@ PKR {fmt(order.finalPricePerTolaPKR)}/tola</p>
                </div>
              </div>
            </div>

            {/* Pricing Breakdown */}
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">Pricing Breakdown</p>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between py-1 border-b border-gray-100">
                  <span className="text-gray-500">Market Price USD</span>
                  <span className="font-semibold">${fmt(order.marketPriceUSD, 2)}/oz</span>
                </div>
                <div className="flex justify-between py-1 border-b border-gray-100">
                  <span className="text-gray-500">Dollar Rate PKR</span>
                  <span className="font-semibold">PKR {fmt(order.dollarRatePKR, 2)}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-gray-100">
                  <span className="text-gray-500">Base Price / Tola</span>
                  <span className="font-semibold">PKR {fmt(order.basePricePerTolaPKR)}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-gray-100">
                  <span className="text-gray-500">Your Markup</span>
                  <span className={`font-semibold ${order.adminDiffPKR > 0 ? 'text-emerald-600' : order.adminDiffPKR < 0 ? 'text-red-500' : 'text-gray-500'}`}>
                    {order.adminDiffPKR > 0 ? '+' : ''}{fmt(order.adminDiffPKR)}
                  </span>
                </div>
                <div className="flex justify-between py-1 pt-1">
                  <span className="font-bold text-gray-700">Final Price / Tola</span>
                  <span className="font-bold text-amber-600">PKR {fmt(order.finalPricePerTolaPKR)}</span>
                </div>
              </div>
            </div>

            {/* Notes */}
            {order.notes && (
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">Notes</p>
                <p className="text-sm text-gray-600 bg-gray-50 rounded-xl p-3">{order.notes}</p>
              </div>
            )}

            {/* Timeline */}
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">Timeline</p>
              <div className="text-xs text-gray-500 space-y-1">
                <p>📅 Created: {fmtDateTime(order.createdAt)}</p>
                {order.approvedAt && <p>✅ Approved: {fmtDateTime(order.approvedAt)}</p>}
                {order.paymentTime && <p>💳 Completed: {fmtDateTime(order.paymentTime)}</p>}
              </div>
            </div>

            {/* Finalized amount if completed */}
            {order.status === 'completed' && order.finalizedAmount != null && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                <p className="text-xs font-bold text-emerald-700 mb-1">Final Amount</p>
                <p className="text-lg font-black text-emerald-800">PKR {fmt(order.finalizedAmount)}</p>
                <p className="text-xs text-emerald-600 mt-0.5">Payment Status: {order.paymentStatus === 'paid' ? '✅ Paid' : '⏳ Pending'}</p>
              </div>
            )}

            {/* Rejection reason */}
            {order.status === 'rejected' && order.rejectionReason && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-3">
                <p className="text-xs font-bold text-red-700 mb-1">Rejection Reason</p>
                <p className="text-sm text-red-600">{order.rejectionReason}</p>
              </div>
            )}

            {/* Actions */}
            <div className="border-t border-gray-100 pt-4">
              {getAvailableActions()}
            </div>
          </div>
        </div>
      </div>

      {/* Status Change Modal */}
      <StatusChangeModal
        open={showStatusModal}
        onClose={() => {
          setShowStatusModal(false);
          setSelectedStatus(null);
        }}
        onConfirm={handleStatusConfirm}
        order={order}
        newStatus={selectedStatus}
        loading={processing}
      />

      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        open={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDeleteConfirm}
        order={order}
        loading={deleting}
      />
    </>
  );
}

// ─── Main Component ─────────────────────────────────────────────────
export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState({ msg: '', type: 'success' });

  const showToast = (msg, type = 'success') => setToast({ msg, type });

  const fetchOrders = useCallback(async (isRefresh = false) => {
    setError('');
    isRefresh ? setRefreshing(true) : setLoading(true);
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (typeFilter) params.orderType = typeFilter;
      
      const res = await adminAPI.getOrders(params);
      const ordersData = res.data?.orders || [];
      setOrders(ordersData);
    } catch (err) {
      console.error('Error fetching orders:', err);
      setError(err.response?.data?.message || 'Failed to load orders');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [statusFilter, typeFilter]);

  useEffect(() => { 
    fetchOrders(); 
  }, [fetchOrders]);

  const handleStatusChange = async (order, newStatus, data = null) => {
    setProcessing(true);
    try {
      let response;
      
      if (newStatus === 'approved') {
        response = await adminAPI.approveOrder(order._id);
        showToast(`Order #${order._id.slice(-6)} approved successfully`);
      } else if (newStatus === 'rejected') {
        response = await adminAPI.rejectOrder(order._id, { reason: data });
        showToast(`Order #${order._id.slice(-6)} rejected`);
      } else if (newStatus === 'completed') {
        response = await adminAPI.completeOrder(order._id, data);
        showToast(`Order #${order._id.slice(-6)} completed successfully`);
      }
      
      // Refresh orders list
      await fetchOrders(true);
      setSelectedOrder(null);
      
      // Open WhatsApp link if available
      if (response?.data?.whatsappLink) {
        const shouldOpen = window.confirm('Would you like to notify the customer via WhatsApp?');
        if (shouldOpen) {
          window.open(response.data.whatsappLink, '_blank');
        }
      }
    } catch (err) {
      showToast(err.response?.data?.message || `Failed to ${newStatus} order`, 'error');
    } finally {
      setProcessing(false);
    }
  };

  const handleDeleteOrder = async (orderId) => {
  setDeleting(true);
  try {
    await adminAPI.deleteOrder(orderId);
    showToast(`Order deleted successfully`);
    await fetchOrders(true);
    setSelectedOrder(null);
  } catch (err) {
    showToast(err.response?.data?.message || 'Failed to delete order', 'error');
  } finally {
    setDeleting(false);
  }
};

  const filtered = orders.filter((o) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      o.customerId?.name?.toLowerCase().includes(q) ||
      o.customerId?.phoneNumber?.includes(q) ||
      o.receiptNumber?.toLowerCase().includes(q)
    );
  });

  const counts = {
    pending: orders.filter((o) => o.status === 'pending').length,
    approved: orders.filter((o) => o.status === 'approved').length,
    completed: orders.filter((o) => o.status === 'completed').length,
    rejected: orders.filter((o) => o.status === 'rejected').length,
    total: orders.length,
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
    <div className="space-y-6 pb-12 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900">Orders Management</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Manage customer buy/sell orders · Total orders: {counts.total}
          </p>
        </div>
        <button onClick={() => fetchOrders(true)} disabled={refreshing}
          className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-sm font-semibold text-gray-700 shadow-sm transition disabled:opacity-50">
          <HiOutlineRefresh className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm font-semibold flex items-center gap-2">
          <HiOutlineExclamationCircle className="w-5 h-5" />
          {error}
        </div>
      )}

      {/* Status stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { key: 'pending', label: 'Pending', count: counts.pending, color: 'text-yellow-700', bg: 'bg-yellow-50 border-yellow-200' },
          { key: 'approved', label: 'Approved', count: counts.approved, color: 'text-blue-700', bg: 'bg-blue-50 border-blue-200' },
          { key: 'completed', label: 'Completed', count: counts.completed, color: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-200' },
          { key: 'rejected', label: 'Rejected', count: counts.rejected, color: 'text-red-700', bg: 'bg-red-50 border-red-200' },
        ].map(({ key, label, count, color, bg }) => (
          <button key={key} onClick={() => setStatusFilter(statusFilter === key ? '' : key)}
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
            placeholder="Search by customer name, phone, or receipt..."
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

      {/* Orders Table */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
          <HiOutlineShoppingBag className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="font-bold text-gray-600 text-lg">No orders found</p>
          <p className="text-sm text-gray-400 mt-1">
            {orders.length === 0 
              ? "No orders have been placed with your shop yet." 
              : "Try adjusting your filters to see more orders."}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="text-left px-5 py-3.5 text-xs font-bold uppercase tracking-widest text-gray-400">Order</th>
                  <th className="text-left px-5 py-3.5 text-xs font-bold uppercase tracking-widest text-gray-400">Customer</th>
                  <th className="text-left px-5 py-3.5 text-xs font-bold uppercase tracking-widest text-gray-400">Quantity</th>
                  <th className="text-left px-5 py-3.5 text-xs font-bold uppercase tracking-widest text-gray-400">Amount</th>
                  <th className="text-left px-5 py-3.5 text-xs font-bold uppercase tracking-widest text-gray-400">Status</th>
                  <th className="text-left px-5 py-3.5 text-xs font-bold uppercase tracking-widest text-gray-400">Date</th>
                  <th className="text-left px-5 py-3.5 text-xs font-bold uppercase tracking-widest text-gray-400">Actions</th>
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
                        {order.receiptNumber && (
                          <span className="text-[10px] text-gray-400 font-mono">#{order.receiptNumber.slice(-8)}</span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-sm font-bold text-gray-900">{order.customerId?.name || '—'}</p>
                      <p className="text-xs text-gray-400">{order.customerId?.phoneNumber || '—'}</p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-sm font-semibold text-gray-700">{order.quantity} {order.unit}</p>
                      <p className="text-xs text-gray-400">{Number(order.quantityInTola).toFixed(2)} tola</p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-sm font-black text-amber-700">PKR {fmt(order.totalAmount)}</p>
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="px-5 py-4 text-xs text-gray-400">
                      {fmtDate(order.createdAt)}
                    </td>
                    <td className="px-5 py-4">
                      <button 
                        onClick={() => setSelectedOrder(order)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-50 hover:bg-amber-50 hover:text-amber-700 text-gray-500 text-xs font-bold transition">
                        <HiOutlineEye className="w-3.5 h-3.5" /> View & Manage
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          {/* Showing info */}
          <div className="px-5 py-3 border-t border-gray-100 bg-gray-50/50">
            <p className="text-xs text-gray-400">
              Showing {filtered.length} of {orders.length} order{orders.length !== 1 ? 's' : ''}
            </p>
          </div>
        </div>
      )}

      {/* Order Detail Modal with Status Management and Delete */}
      <OrderDetailModal
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        onStatusChange={handleStatusChange}
        onDelete={handleDeleteOrder}
        processing={processing}
        deleting={deleting}
      />

      <Toast msg={toast.msg} type={toast.type} onClose={() => setToast({ msg: '', type: 'success' })} />
    </div>
  );
}