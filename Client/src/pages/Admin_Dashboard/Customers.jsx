// frontend/src/pages/Admin_Dashboard/Customers.jsx
import { useState, useEffect, useCallback } from 'react';
import * as adminAPI from '../../services/adminApi';
import {
  HiOutlineRefresh, HiOutlineSearch, HiOutlineEye, HiOutlineCheck,
  HiOutlineX, HiOutlineShieldCheck, HiOutlineFlag, HiOutlinePhone,
  HiOutlineLocationMarker, HiOutlineExclamationCircle, HiOutlineUsers,
  HiOutlineTrash
} from 'react-icons/hi';

const fmt = (n) => n != null ? Number(n).toLocaleString('en-PK') : '—';
const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-PK', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';

const STATUS_CFG = {
  pending:  { label: 'Pending',  bg: 'bg-yellow-50',  text: 'text-yellow-700',  border: 'border-yellow-200' },
  approved: { label: 'Approved', bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
  rejected: { label: 'Rejected', bg: 'bg-red-50',     text: 'text-red-600',     border: 'border-red-200' },
};

function StatusBadge({ status }) {
  const c = STATUS_CFG[status] || STATUS_CFG.pending;
  return <span className={`inline-flex px-2.5 py-1 rounded-xl text-xs font-bold border ${c.bg} ${c.text} ${c.border}`}>{c.label}</span>;
}

const AVATAR_COLORS = [
  'from-amber-400 to-yellow-500',
  'from-blue-400 to-indigo-500',
  'from-emerald-400 to-teal-500',
  'from-rose-400 to-pink-500',
  'from-violet-400 to-purple-500',
];
const getAvatarColor = (name) => AVATAR_COLORS[(name?.charCodeAt(0) || 0) % AVATAR_COLORS.length];
const getInitials = (name) => name ? name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) : '?';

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
function DeleteConfirmModal({ open, onClose, onConfirm, customer, loading }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4">
        <div className="text-center">
          <div className="w-12 h-12 rounded-2xl bg-red-50 flex items-center justify-center mx-auto mb-3">
            <HiOutlineTrash className="w-6 h-6 text-red-500" />
          </div>
          <p className="font-bold text-gray-900 text-lg">Delete Customer?</p>
          <p className="text-sm text-gray-500 mt-1">
            Are you sure you want to delete {customer?.name}? This action cannot be undone.
          </p>
        </div>
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50">
            Cancel
          </button>
          <button onClick={onConfirm} disabled={loading}
            className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white bg-red-500 hover:bg-red-600 disabled:opacity-60">
            {loading ? 'Deleting...' : 'Delete Customer'}
          </button>
        </div>
      </div>
    </div>
  );
}

function ConfirmDialog({ open, title, message, onConfirm, onCancel, loading, confirmClass = 'bg-amber-500 hover:bg-amber-600' }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4">
        <div className="text-center">
          <p className="font-bold text-gray-900 text-lg">{title}</p>
          <p className="text-sm text-gray-500 mt-1">{message}</p>
        </div>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm font-semibold text-gray-600">Cancel</button>
          <button onClick={onConfirm} disabled={loading}
            className={`flex-1 py-2.5 rounded-xl text-sm font-bold text-white ${confirmClass} disabled:opacity-60`}>
            {loading ? 'Processing...' : 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  );
}

function FlagModal({ open, onClose, onConfirm, loading }) {
  const [reason, setReason] = useState('');
  const [err, setErr] = useState('');
  if (!open) return null;
  const handleConfirm = () => {
    if (!reason.trim()) { setErr('Please provide a reason'); return; }
    onConfirm(reason);
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4">
        <div className="text-center">
          <p className="font-bold text-gray-900 text-lg">Flag as Scam</p>
          <p className="text-sm text-gray-500 mt-1">This deactivates the account and notifies super admin</p>
        </div>
        <textarea value={reason} onChange={(e) => { setReason(e.target.value); setErr(''); }}
          placeholder="Reason (e.g., suspicious activity, payment issues)..." rows={3}
          className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-red-400 focus:outline-none resize-none" />
        {err && <p className="text-xs text-red-500">{err}</p>}
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm font-semibold text-gray-600">Cancel</button>
          <button onClick={handleConfirm} disabled={loading}
            className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white bg-red-500 hover:bg-red-600 disabled:opacity-60">
            {loading ? 'Processing...' : 'Flag Customer'}
          </button>
        </div>
      </div>
    </div>
  );
}

function CustomerDetailModal({ customer, onClose, onApprove, onReject, onTrust, onFlag, onDelete, processing, deleting }) {
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  
  if (!customer) return null;
  
  const handleDeleteClick = () => {
    setShowDeleteModal(true);
  };

  const handleDeleteConfirm = async () => {
    await onDelete(customer._id);
    setShowDeleteModal(false);
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
        <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
          <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-2 flex-wrap">
              <StatusBadge status={customer.status} />
              {customer.isTrusted && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-black bg-blue-50 text-blue-700 border border-blue-200">
                  <HiOutlineShieldCheck className="w-3 h-3" /> Trusted
                </span>
              )}
              {customer.isFlagged && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-black bg-red-50 text-red-700 border border-red-200">
                  <HiOutlineFlag className="w-3 h-3" /> Flagged
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleDeleteClick}
                disabled={deleting}
                className="w-8 h-8 rounded-xl hover:bg-red-50 hover:text-red-600 flex items-center justify-center text-gray-400 transition"
                title="Delete Customer"
              >
                <HiOutlineTrash className="w-4 h-4" />
              </button>
              <button onClick={onClose} className="w-8 h-8 rounded-xl hover:bg-gray-100 flex items-center justify-center text-gray-400">
                <HiOutlineX className="w-5 h-5" />
              </button>
            </div>
          </div>
          <div className="p-6 space-y-5">
            {/* Profile */}
            <div className="flex items-center gap-4">
              <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${getAvatarColor(customer.name)} flex items-center justify-center`}>
                <span className="text-white font-black text-xl">{getInitials(customer.name)}</span>
              </div>
              <div>
                <p className="text-xl font-black text-gray-900">{customer.name}</p>
                <p className="text-sm text-gray-500">{customer.email}</p>
              </div>
            </div>

            {/* Contact */}
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">Contact</p>
              <div className="space-y-2">
                {customer.phoneNumber && (
                  <div className="flex items-center gap-3 text-sm"><HiOutlinePhone className="w-4 h-4 text-gray-400" /><span>{customer.phoneNumber}</span></div>
                )}
                {customer.whatsappNumber && (
                  <div className="flex items-center gap-3 text-sm"><HiOutlinePhone className="w-4 h-4 text-green-500" /><span>{customer.whatsappNumber}</span></div>
                )}
                {customer.address && (
                  <div className="flex items-center gap-3 text-sm"><HiOutlineLocationMarker className="w-4 h-4 text-gray-400" /><span>{customer.address}</span></div>
                )}
                {customer.city && (
                  <div className="flex items-center gap-3 text-sm"><HiOutlineLocationMarker className="w-4 h-4 text-gray-400" /><span>{customer.city}</span></div>
                )}
              </div>
            </div>

            {/* Activity */}
            {(customer.totalOrders > 0 || customer.totalSpent > 0) && (
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">Activity</p>
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-gray-50 rounded-xl p-3 text-center">
                    <p className="text-2xl font-black text-gray-900">{customer.totalOrders}</p>
                    <p className="text-xs text-gray-500">Total Orders</p>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-3 text-center">
                    <p className="text-2xl font-black text-amber-600">PKR {fmt(customer.totalSpent)}</p>
                    <p className="text-xs text-gray-500">Total Spent</p>
                  </div>
                </div>
              </div>
            )}

            {/* Member since */}
            {customer.createdAt && (
              <p className="text-xs text-gray-400">Member since: {fmtDate(customer.createdAt)}</p>
            )}

            {/* Flag Reason */}
            {customer.isFlagged && customer.flagReason && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-3">
                <p className="text-xs font-bold text-red-700 mb-1">Flag Reason</p>
                <p className="text-sm text-red-600">{customer.flagReason}</p>
              </div>
            )}

            {/* Actions */}
            {customer.status === 'pending' && (
              <div className="border-t border-gray-100 pt-4 flex gap-3">
                <button onClick={() => onApprove(customer)} disabled={processing}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-sm disabled:opacity-60">
                  Approve
                </button>
                <button onClick={() => onReject(customer)} disabled={processing}
                  className="flex-1 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white font-bold text-sm disabled:opacity-60">
                  Reject
                </button>
              </div>
            )}
            {customer.status === 'approved' && !customer.isTrusted && !customer.isFlagged && (
              <div className="border-t border-gray-100 pt-4 flex gap-3">
                <button onClick={() => onTrust(customer)} disabled={processing}
                  className="flex-1 py-2.5 rounded-xl bg-blue-500 hover:bg-blue-600 text-white font-bold text-sm disabled:opacity-60">
                  <HiOutlineShieldCheck className="w-4 h-4 inline mr-1" /> Mark Trusted
                </button>
                <button onClick={() => onFlag(customer)} disabled={processing}
                  className="flex-1 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white font-bold text-sm disabled:opacity-60">
                  <HiOutlineFlag className="w-4 h-4 inline mr-1" /> Flag Scam
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        open={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDeleteConfirm}
        customer={customer}
        loading={deleting}
      />
    </>
  );
}

// ─── Main ─────────────────────────────────────────────────
export default function AdminCustomers() {
  const [customers, setCustomers] = useState([]);
  const [pendingCustomers, setPendingCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [flagModal, setFlagModal] = useState({ open: false, customer: null });
  const [confirmDialog, setConfirmDialog] = useState({ open: false, action: '', customer: null });
  const [showPendingOnly, setShowPendingOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState({ msg: '', type: 'success' });

  const showToast = (msg, type = 'success') => setToast({ msg, type });

  const fetchCustomers = useCallback(async (isRefresh = false) => {
    setError('');
    isRefresh ? setRefreshing(true) : setLoading(true);
    try {
      const [allRes, pendingRes] = await Promise.all([
        adminAPI.getAllCustomers(),
        adminAPI.getPendingCustomers(),
      ]);
      setCustomers(allRes.data?.customers || []);
      setPendingCustomers(pendingRes.data?.customers || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load customers');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchCustomers(); }, [fetchCustomers]);

  const handleApprove = async (customer) => {
    setProcessing(true);
    try {
      const res = await adminAPI.approveCustomer(customer._id);
      showToast(`${customer.name} approved`);
      fetchCustomers(true);
      setSelectedCustomer(null);
      if (res.data?.whatsappLink) window.open(res.data.whatsappLink, '_blank');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to approve', 'error');
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async (customer) => {
    setProcessing(true);
    try {
      await adminAPI.rejectCustomer(customer._id, { reason: 'Registration rejected by shop' });
      showToast(`${customer.name} rejected`);
      fetchCustomers(true);
      setSelectedCustomer(null);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to reject', 'error');
    } finally {
      setProcessing(false);
      setConfirmDialog({ open: false, action: '', customer: null });
    }
  };

  const handleTrust = async (customer) => {
    setProcessing(true);
    try {
      await adminAPI.trustCustomer(customer._id);
      showToast(`${customer.name} marked as trusted`);
      fetchCustomers(true);
      setSelectedCustomer(null);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to mark trusted', 'error');
    } finally {
      setProcessing(false);
      setConfirmDialog({ open: false, action: '', customer: null });
    }
  };

  const handleFlag = async (customerId, reason) => {
    setProcessing(true);
    try {
      await adminAPI.flagCustomer(customerId, { reason });
      showToast('Customer flagged as scam');
      fetchCustomers(true);
      setFlagModal({ open: false, customer: null });
      setSelectedCustomer(null);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to flag customer', 'error');
    } finally {
      setProcessing(false);
    }
  };
const handleDeleteCustomer = async (customerId) => {
  setDeleting(true);
  try {
    await adminAPI.deleteCustomer(customerId);
    showToast(`Customer deleted successfully`);
    await fetchCustomers(true);
    setSelectedCustomer(null);
  } catch (err) {
    showToast(err.response?.data?.message || 'Failed to delete customer', 'error');
  } finally {
    setDeleting(false);
  }
};

  const displayList = showPendingOnly ? pendingCustomers : customers;
  const filtered = displayList.filter((c) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return c.name?.toLowerCase().includes(q) || c.email?.toLowerCase().includes(q) || c.phoneNumber?.includes(q);
  });

  const pendingCount = pendingCustomers.length;
  const approvedCount = customers.filter((c) => c.status === 'approved').length;
  const trustedCount = customers.filter((c) => c.isTrusted).length;
  const flaggedCount = customers.filter((c) => c.isFlagged).length;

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
          <h1 className="text-2xl font-black text-gray-900">Customers</h1>
          <p className="text-sm text-gray-500 mt-0.5">Manage your shop customers</p>
        </div>
        <button onClick={() => fetchCustomers(true)} disabled={refreshing}
          className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-sm font-semibold text-gray-700 shadow-sm transition disabled:opacity-50">
          <HiOutlineRefresh className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm font-semibold">{error}</div>}

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Pending Approval', count: pendingCount, color: 'text-yellow-700', bg: 'bg-yellow-50', border: 'border-yellow-200' },
          { label: 'Approved', count: approvedCount, color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200' },
          { label: 'Trusted', count: trustedCount, color: 'text-blue-700', bg: 'bg-blue-50', border: 'border-blue-200' },
          { label: 'Flagged', count: flaggedCount, color: 'text-red-700', bg: 'bg-red-50', border: 'border-red-200' },
        ].map(({ label, count, color, bg, border }) => (
          <div key={label} className={`rounded-2xl border ${border} ${bg} px-4 py-3 text-center`}>
            <p className={`text-2xl font-black ${color}`}>{count}</p>
            <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <HiOutlineSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, or phone..."
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-400" />
        </div>
        <button onClick={() => setShowPendingOnly(!showPendingOnly)}
          className={`px-4 py-2.5 rounded-xl text-sm font-bold transition ${showPendingOnly ? 'bg-amber-500 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:border-amber-300'}`}>
          {showPendingOnly ? 'All Customers' : `Pending (${pendingCount})`}
        </button>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
          <HiOutlineUsers className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="font-bold text-gray-600">{showPendingOnly ? 'No pending customers' : 'No customers found'}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((customer) => (
            <div key={customer._id} className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm hover:shadow-md transition-all">
              <div className="flex items-start gap-3">
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${getAvatarColor(customer.name)} flex items-center justify-center shrink-0`}>
                  <span className="text-white font-black text-sm">{getInitials(customer.name)}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-black text-gray-900 truncate">{customer.name}</p>
                    <StatusBadge status={customer.status} />
                  </div>
                  <p className="text-xs text-gray-400 truncate">{customer.email}</p>
                  <p className="text-xs text-gray-400">{customer.phoneNumber}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1 mt-3">
                {customer.isTrusted && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-black bg-blue-50 text-blue-700 border border-blue-200">
                    <HiOutlineShieldCheck className="w-3 h-3" /> Trusted
                  </span>
                )}
                {customer.isFlagged && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-black bg-red-50 text-red-700 border border-red-200">
                    <HiOutlineFlag className="w-3 h-3" /> Flagged
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-50">
                <div className="text-xs text-gray-400">
                  <span>{customer.totalOrders || 0} orders</span>
                  {customer.totalSpent > 0 && <span className="ml-2">· PKR {fmt(customer.totalSpent)}</span>}
                </div>
                <button onClick={() => setSelectedCustomer(customer)}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-gray-50 hover:bg-amber-50 hover:text-amber-700 text-gray-500 text-xs font-bold transition">
                  <HiOutlineEye className="w-3.5 h-3.5" /> View
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modals */}
      <CustomerDetailModal
        customer={selectedCustomer}
        onClose={() => setSelectedCustomer(null)}
        onApprove={handleApprove}
        onReject={(c) => setConfirmDialog({ open: true, action: 'reject', customer: c })}
        onTrust={(c) => setConfirmDialog({ open: true, action: 'trust', customer: c })}
        onFlag={(c) => setFlagModal({ open: true, customer: c })}
        onDelete={handleDeleteCustomer}
        processing={processing}
        deleting={deleting}
      />
      <FlagModal
        open={flagModal.open}
        onClose={() => setFlagModal({ open: false, customer: null })}
        onConfirm={(reason) => handleFlag(flagModal.customer?._id, reason)}
        loading={processing}
      />
      <ConfirmDialog
        open={confirmDialog.open}
        title={confirmDialog.action === 'reject' ? 'Reject Customer' : 'Mark as Trusted'}
        message={
          confirmDialog.action === 'reject'
            ? `Reject ${confirmDialog.customer?.name}'s registration?`
            : `${confirmDialog.customer?.name} will auto-approve all future orders.`
        }
        onConfirm={() => {
          if (confirmDialog.action === 'reject') handleReject(confirmDialog.customer);
          if (confirmDialog.action === 'trust') handleTrust(confirmDialog.customer);
        }}
        onCancel={() => setConfirmDialog({ open: false, action: '', customer: null })}
        loading={processing}
        confirmClass={confirmDialog.action === 'reject' ? 'bg-red-500 hover:bg-red-600' : 'bg-blue-500 hover:bg-blue-600'}
      />
      <Toast msg={toast.msg} type={toast.type} onClose={() => setToast({ msg: '', type: 'success' })} />
    </div>
  );
}