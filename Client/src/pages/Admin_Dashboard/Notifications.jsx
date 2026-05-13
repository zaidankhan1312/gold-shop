// frontend/src/pages/Admin_Dashboard/Notifications.jsx
import { useState, useEffect, useCallback } from 'react';
import * as adminAPI from '../../services/adminApi';
import { 
  HiOutlineRefresh, 
  HiOutlineBell, 
  HiOutlineCheck, 
  HiOutlineCheckCircle, 
  HiOutlineExclamationCircle,
  HiOutlineShoppingBag,
  HiOutlineCurrencyDollar,
  HiOutlineUserGroup,
  HiOutlineShieldCheck,
  HiOutlineFlag,
  HiOutlineX,
  HiOutlineInbox
} from 'react-icons/hi';

const timeAgo = (dateStr) => {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  const diff = Date.now() - date.getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  if (hours < 24) return `${hours} hour${hours !== 1 ? 's' : ''} ago`;
  if (days < 7) return `${days} day${days !== 1 ? 's' : ''} ago`;
  return date.toLocaleDateString('en-PK', { month: 'short', day: 'numeric', year: 'numeric' });
};

const formatDateTime = (dateStr) => {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleString('en-PK', { 
    dateStyle: 'medium', 
    timeStyle: 'short' 
  });
};

const TYPE_CONFIG = {
  order: { 
    label: 'Order', 
    bg: 'bg-blue-50', 
    text: 'text-blue-700', 
    border: 'border-blue-200',
    icon: HiOutlineShoppingBag,
    gradient: 'from-blue-50 to-blue-100'
  },
  price_update: { 
    label: 'Price Update', 
    bg: 'bg-amber-50', 
    text: 'text-amber-700', 
    border: 'border-amber-200',
    icon: HiOutlineCurrencyDollar,
    gradient: 'from-amber-50 to-amber-100'
  },
  customer_approval: { 
    label: 'Customer', 
    bg: 'bg-violet-50', 
    text: 'text-violet-700', 
    border: 'border-violet-200',
    icon: HiOutlineUserGroup,
    gradient: 'from-violet-50 to-violet-100'
  },
  customer_flagged: { 
    label: 'Flagged', 
    bg: 'bg-red-50', 
    text: 'text-red-700', 
    border: 'border-red-200',
    icon: HiOutlineFlag,
    gradient: 'from-red-50 to-red-100'
  },
  system: { 
    label: 'System', 
    bg: 'bg-gray-50', 
    text: 'text-gray-600', 
    border: 'border-gray-200',
    icon: HiOutlineExclamationCircle,
    gradient: 'from-gray-50 to-gray-100'
  },
};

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

export default function AdminNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [markingAll, setMarkingAll] = useState(false);
  const [filter, setFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('');

  const fetchNotifications = useCallback(async (isRefresh = false) => {
    setError('');
    isRefresh ? setRefreshing(true) : setLoading(true);
    try {
      const res = await adminAPI.getNotifications();
      console.log('Notifications response:', res.data);
      setNotifications(res.data?.notifications || []);
      setUnreadCount(res.data?.unreadCount || 0);
    } catch (err) {
      console.error('Error fetching notifications:', err);
      setError(err.response?.data?.message || 'Failed to load notifications');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { 
    fetchNotifications(); 
  }, [fetchNotifications]);

  const handleMarkRead = async (id) => {
    try {
      await adminAPI.markNotificationRead(id);
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
      setUnreadCount(c => Math.max(0, c - 1));
    } catch (err) {
      console.error('Failed to mark read', err);
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0) return;
    setMarkingAll(true);
    try {
      await adminAPI.markAllNotificationsRead();
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
      showToast('All notifications marked as read');
    } catch (err) {
      console.error('Failed to mark all read', err);
      showToast('Failed to mark all as read', 'error');
    } finally {
      setMarkingAll(false);
    }
  };

  const showToast = (msg, type = 'success') => {
    // You can implement toast here or use the existing Toast component
    console.log(msg);
  };

  const filteredNotifications = notifications.filter(n => {
    if (filter === 'unread' && n.isRead) return false;
    if (filter === 'read' && !n.isRead) return false;
    if (typeFilter && n.type !== typeFilter) return false;
    return true;
  });

  const types = [...new Set(notifications.map(n => n.type).filter(Boolean))];

  const counts = {
    total: notifications.length,
    unread: unreadCount,
    read: notifications.length - unreadCount,
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="relative w-12 h-12">
          <div className="absolute inset-0 rounded-full border-2 border-amber-100" />
          <div className="absolute inset-0 rounded-full border-2 border-t-amber-500 animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-500 flex items-center justify-center shadow-lg">
              <HiOutlineBell className="w-7 h-7 text-white" />
            </div>
            {unreadCount > 0 && (
              <span className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-500 text-white text-[11px] font-black flex items-center justify-center shadow-md ring-2 ring-white">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </div>
          <div>
            <h1 className="text-2xl font-black text-gray-900 tracking-tight">Notifications</h1>
            <p className="text-sm text-gray-500 mt-0.5">
              Stay updated with your latest activities
            </p>
          </div>
        </div>

        <div className="flex gap-3">
          {unreadCount > 0 && (
            <button 
              onClick={handleMarkAllRead} 
              disabled={markingAll}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white text-sm font-bold shadow-sm transition-all duration-200 hover:shadow-md"
            >
              {markingAll ? (
                <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              ) : (
                <HiOutlineCheckCircle className="w-4 h-4" />
              )}
              Mark all as read
            </button>
          )}
          <button 
            onClick={() => fetchNotifications(true)} 
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-sm font-semibold text-gray-700 shadow-sm transition-all duration-200 disabled:opacity-50"
          >
            <HiOutlineRefresh className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex items-center gap-3">
          <HiOutlineExclamationCircle className="w-5 h-5 text-red-500" />
          <p className="text-sm text-red-600 flex-1">{error}</p>
          <button onClick={() => fetchNotifications()} className="text-red-600 hover:text-red-700 text-sm font-semibold">
            Retry
          </button>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { key: 'all', label: 'All', count: counts.total, color: 'text-gray-700', bg: 'bg-gray-50', border: 'border-gray-200', icon: HiOutlineBell },
          { key: 'unread', label: 'Unread', count: counts.unread, color: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200', icon: HiOutlineExclamationCircle },
          { key: 'read', label: 'Read', count: counts.read, color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200', icon: HiOutlineCheckCircle },
        ].map(({ key, label, count, color, bg, border, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`rounded-2xl border ${border} ${filter === key ? bg : 'bg-white'} px-4 py-3 text-center transition-all duration-200 hover:shadow-sm`}
          >
            <Icon className={`w-5 h-5 mx-auto mb-1 ${filter === key ? color : 'text-gray-400'}`} />
            <p className={`text-2xl font-black ${filter === key ? color : 'text-gray-900'}`}>{count}</p>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-0.5">{label}</p>
          </button>
        ))}
      </div>

      {/* Type Filter */}
      {types.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setTypeFilter('')}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-all duration-200 ${
              !typeFilter 
                ? 'bg-gray-900 text-white shadow-md' 
                : 'bg-white border border-gray-200 text-gray-600 hover:border-gray-300'
            }`}
          >
            All Types
          </button>
          {types.map((type) => {
            const cfg = TYPE_CONFIG[type] || TYPE_CONFIG.system;
            const Icon = cfg.icon;
            return (
              <button
                key={type}
                onClick={() => setTypeFilter(typeFilter === type ? '' : type)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all duration-200 ${
                  typeFilter === type 
                    ? `${cfg.bg} ${cfg.text} border ${cfg.border} shadow-sm` 
                    : 'bg-white border border-gray-200 text-gray-500 hover:border-gray-300'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {cfg.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Notifications List */}
      {filteredNotifications.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-gray-100 shadow-sm">
          <div className="w-20 h-20 rounded-full bg-gray-50 flex items-center justify-center mx-auto mb-4">
            <HiOutlineInbox className="w-10 h-10 text-gray-300" />
          </div>
          <p className="font-bold text-gray-600 text-lg">No notifications</p>
          <p className="text-sm text-gray-400 mt-1">
            {filter !== 'all' || typeFilter 
              ? 'Try changing your filters' 
              : 'You\'re all caught up! New notifications will appear here'}
          </p>
          {(filter !== 'all' || typeFilter) && (
            <button
              onClick={() => { setFilter('all'); setTypeFilter(''); }}
              className="mt-4 px-4 py-2 rounded-xl bg-amber-50 text-amber-600 text-sm font-semibold hover:bg-amber-100 transition"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredNotifications.map((notif, index) => {
            const cfg = TYPE_CONFIG[notif.type] || TYPE_CONFIG.system;
            const Icon = cfg.icon;
            const isUnread = !notif.isRead;
            
            return (
              <div 
                key={notif._id} 
                className={`group relative rounded-2xl transition-all duration-300 hover:shadow-lg ${
                  isUnread 
                    ? 'bg-gradient-to-r ' + cfg.gradient + ' border-l-4 border-l-amber-400' 
                    : 'bg-white border border-gray-100'
                }`}
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <div className={`flex items-start gap-4 p-5 ${isUnread ? 'pl-4' : ''}`}>
                  {/* Icon */}
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${cfg.bg} ${cfg.border} border`}>
                    <Icon className={`w-5 h-5 ${cfg.text}`} />
                  </div>
                  
                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3 flex-wrap mb-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className={`text-sm font-black ${isUnread ? 'text-gray-900' : 'text-gray-700'}`}>
                          {notif.title}
                        </p>
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold ${cfg.bg} ${cfg.text} ${cfg.border} border`}>
                          <Icon className="w-2.5 h-2.5" />
                          {cfg.label}
                        </span>
                        {isUnread && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-amber-100 text-amber-700 border border-amber-200">
                            <HiOutlineExclamationCircle className="w-2.5 h-2.5" />
                            New
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[11px] text-gray-400 font-medium whitespace-nowrap">
                          {timeAgo(notif.createdAt)}
                        </span>
                        {isUnread && (
                          <button 
                            onClick={() => handleMarkRead(notif._id)}
                            className="opacity-0 group-hover:opacity-100 w-7 h-7 rounded-lg bg-emerald-50 hover:bg-emerald-100 flex items-center justify-center text-emerald-600 transition-all duration-200"
                            title="Mark as read"
                          >
                            <HiOutlineCheck className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className={`text-sm leading-relaxed ${isUnread ? 'text-gray-700' : 'text-gray-500'}`}>
                      {notif.message}
                    </p>
                    <p className="text-[10px] text-gray-400 mt-2">
                      {formatDateTime(notif.createdAt)}
                    </p>
                    
                    {/* Data preview if available */}
                    {notif.data && Object.keys(notif.data).length > 0 && (
                      <div className="mt-2 pt-2 border-t border-gray-100">
                        <pre className="text-[10px] text-gray-400 font-mono whitespace-pre-wrap break-all">
                          {JSON.stringify(notif.data, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Footer Info */}
      {filteredNotifications.length > 0 && (
        <div className="text-center pt-4">
          <p className="text-xs text-gray-400">
            Showing {filteredNotifications.length} of {notifications.length} notification{notifications.length !== 1 ? 's' : ''}
          </p>
        </div>
      )}
    </div>
  );
}