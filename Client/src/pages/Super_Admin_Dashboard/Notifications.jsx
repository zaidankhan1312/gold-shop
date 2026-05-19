import { useState, useEffect, useCallback } from "react";
import * as saAPI from "../../services/superAdminApi";

const TYPE_CONFIG = {
  price_update:     { label: "Price Update",     bg: "bg-amber-50",   text: "text-amber-700",   border: "border-amber-200",   icon: "M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" },
  order:            { label: "Order",            bg: "bg-blue-50",    text: "text-blue-700",    border: "border-blue-200",    icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" },
  customer_approval:{ label: "Customer",         bg: "bg-violet-50",  text: "text-violet-700",  border: "border-violet-200",  icon: "M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" },
  customer_flagged: { label: "Flagged",          bg: "bg-red-50",     text: "text-red-700",     border: "border-red-200",     icon: "M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" },
  default:          { label: "Notification",     bg: "bg-gray-50",    text: "text-gray-600",    border: "border-gray-200",    icon: "M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" },
};

const Ico = ({ d, className = "w-4 h-4" }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
    <path strokeLinecap="round" strokeLinejoin="round" d={d} />
  </svg>
);

const ICONS = {
  refresh:  "M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15",
  bell:     "M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9",
  check:    "M5 13l4 4L19 7",
  checkAll: "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z",
  alert:    "M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z",
  filter:   "M3 4a1 1 0 011-1h16a1 1 0 011 1v2a1 1 0 01-.293.707L13 13.414V19a1 1 0 01-.553.894l-4 2A1 1 0 017 21v-7.586L3.293 6.707A1 1 0 013 6V4z",
  close:    "M6 18L18 6M6 6l12 12",
  dot:      "M12 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0",
  inbox:    "M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4",
};

function timeAgo(dateStr) {
  if (!dateStr) return "—";
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins  = Math.floor(diff / 60_000);
  const hours = Math.floor(diff / 3_600_000);
  const days  = Math.floor(diff / 86_400_000);
  if (mins < 1)  return "just now";
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7)  return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString("en-PK", { month: "short", day: "numeric" });
}

function fullDate(dateStr) {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" });
}

function NotificationCard({ notif, onMarkRead }) {
  const cfg = TYPE_CONFIG[notif.type] ?? TYPE_CONFIG.default;
  const isUnread = !notif.isRead;

  return (
    <div className={`group relative rounded-2xl transition-all duration-300 hover:shadow-lg ${
      isUnread 
        ? "bg-gradient-to-r from-amber-50/50 to-transparent border-l-4 border-l-amber-400" 
        : "bg-white border border-gray-100"
    }`}>
      <div className={`flex items-start gap-5 p-5 ${isUnread ? "pl-4" : ""}`}>
        {/* Icon */}
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${cfg.bg} ${cfg.border} border shadow-sm`}>
          <Ico d={cfg.icon} className={`w-5 h-5 ${cfg.text}`} />
        </div>
        
        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-3 flex-wrap mb-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <p className={`text-base font-black ${isUnread ? "text-gray-900" : "text-gray-700"}`}>
                {notif.title}
              </p>
              <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold ${cfg.bg} ${cfg.text} ${cfg.border} border`}>
                <Ico d={cfg.icon} className="w-2.5 h-2.5" />
                {cfg.label}
              </span>
              {isUnread && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-amber-100 text-amber-700 border border-amber-200">
                  <Ico d={ICONS.dot} className="w-2 h-2" />
                  New
                </span>
              )}
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className="text-xs text-gray-400 font-medium whitespace-nowrap">
                {timeAgo(notif.createdAt)}
              </span>
              {isUnread && (
                <button 
                  onClick={() => onMarkRead(notif._id)}
                  className="opacity-0 group-hover:opacity-100 w-7 h-7 rounded-lg bg-emerald-50 hover:bg-emerald-100 flex items-center justify-center text-emerald-600 transition-all duration-200"
                  title="Mark as read"
                >
                  <Ico d={ICONS.check} className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
          <p className={`text-sm leading-relaxed ${isUnread ? "text-gray-700" : "text-gray-500"}`}>
            {notif.message}
          </p>
          <p className="text-xs text-gray-400 mt-2 flex items-center gap-1">
            <Ico d={ICONS.dot} className="w-1.5 h-1.5" />
            {fullDate(notif.createdAt)}
          </p>
        </div>
      </div>
    </div>
  );
}

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount]     = useState(0);
  const [loading, setLoading]             = useState(true);
  const [refreshing, setRefreshing]       = useState(false);
  const [error, setError]                 = useState("");
  const [markingAll, setMarkingAll]       = useState(false);
  const [markingId, setMarkingId]         = useState(null);

  const [filter, setFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("");

  const fetchNotifications = useCallback(async (isRefresh = false) => {
    setError("");
    isRefresh ? setRefreshing(true) : setLoading(true);
    try {
      const res = await saAPI.getNotifications();
      const d = res.data ?? res;
      setNotifications(d.notifications ?? []);
      setUnreadCount(d.unreadCount ?? 0);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load notifications.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchNotifications(); }, [fetchNotifications]);

  const handleMarkRead = async (id) => {
    setMarkingId(id);
    try {
      await saAPI.markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // silent fail
    } finally {
      setMarkingId(null);
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0) return;
    setMarkingAll(true);
    try {
      await saAPI.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // silent fail
    } finally {
      setMarkingAll(false);
    }
  };

  const filtered = notifications.filter((n) => {
    const matchRead =
      filter === "all" ||
      (filter === "unread" && !n.isRead) ||
      (filter === "read"   && n.isRead);
    const matchType = !typeFilter || n.type === typeFilter;
    return matchRead && matchType;
  });

  const types = [...new Set(notifications.map((n) => n.type).filter(Boolean))];

  if (loading)
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-4">
          <div className="relative w-12 h-12">
            <div className="absolute inset-0 rounded-full border-2 border-amber-100" />
            <div className="absolute inset-0 rounded-full border-2 border-t-amber-500 animate-spin" />
          </div>
          <p className="text-amber-600 text-sm font-semibold tracking-widest uppercase">Loading notifications…</p>
        </div>
      </div>
    );

  if (error)
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center">
        <div className="w-14 h-14 rounded-2xl bg-red-50 flex items-center justify-center text-red-400">
          <Ico d={ICONS.alert} className="w-7 h-7" />
        </div>
        <div>
          <p className="font-black text-gray-900 text-lg">Failed to load notifications</p>
          <p className="text-sm text-gray-500 mt-1">{error}</p>
        </div>
        <button onClick={() => fetchNotifications()} className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-sm font-bold rounded-xl transition">
          Try Again
        </button>
      </div>
    );

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-500 flex items-center justify-center shadow-lg">
              <Ico d={ICONS.bell} className="w-7 h-7 text-white" />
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
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white text-sm font-bold shadow-sm transition-all duration-200 hover:shadow-md"
            >
              {markingAll ? (
                <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              ) : (
                <Ico d={ICONS.checkAll} className="w-4 h-4" />
              )}
              Mark all as read
            </button>
          )}
          <button 
            onClick={() => fetchNotifications(true)} 
            disabled={refreshing}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-sm font-semibold text-gray-700 shadow-sm transition-all duration-200 disabled:opacity-50"
          >
            <Ico d={ICONS.refresh} className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { key: "all",    label: "Total",   count: notifications.length, color: "text-amber-700", bg: "bg-amber-50", border: "border-amber-200", icon: ICONS.bell },
          { key: "unread", label: "Unread",  count: unreadCount,           color: "text-blue-700",  bg: "bg-blue-50",  border: "border-blue-200",  icon: ICONS.alert },
          { key: "read",   label: "Read",    count: notifications.length - unreadCount, color: "text-emerald-700", bg: "bg-emerald-50", border: "border-emerald-200", icon: ICONS.check },
        ].map(({ key, label, count, color, bg, border, icon }) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`rounded-2xl border ${border} ${filter === key ? bg : "bg-white"} px-5 py-4 text-center transition-all duration-200 hover:shadow-md group`}
          >
            <Ico d={icon} className={`w-6 h-6 mx-auto mb-2 ${filter === key ? color : "text-gray-400"} group-hover:scale-110 transition-transform duration-200`} />
            <p className={`text-3xl font-black ${filter === key ? color : "text-gray-900"}`}>{count}</p>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">{label}</p>
          </button>
        ))}
      </div>

      {/* Type Filters */}
      {types.length > 0 && (
        <div className="flex flex-wrap gap-2 pb-2 border-b border-gray-100">
          <button
            onClick={() => setTypeFilter("")}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-all duration-200 ${
              !typeFilter 
                ? "bg-gray-900 text-white shadow-md" 
                : "bg-white border border-gray-200 text-gray-600 hover:border-gray-300"
            }`}
          >
            All Types
          </button>
          {types.map((type) => {
            const cfg = TYPE_CONFIG[type] ?? TYPE_CONFIG.default;
            const Icon = () => <Ico d={cfg.icon} className="w-3.5 h-3.5" />;
            return (
              <button
                key={type}
                onClick={() => setTypeFilter(typeFilter === type ? "" : type)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all duration-200 ${
                  typeFilter === type 
                    ? `${cfg.bg} ${cfg.text} border ${cfg.border} shadow-sm` 
                    : "bg-white border border-gray-200 text-gray-500 hover:border-gray-300"
                }`}
              >
                <Icon />
                {cfg.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Notifications List */}
      {filtered.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-gray-100 shadow-sm">
          <div className="w-20 h-20 rounded-full bg-gray-50 flex items-center justify-center mx-auto mb-4">
            <Ico d={ICONS.inbox} className="w-10 h-10 text-gray-300" />
          </div>
          <p className="font-bold text-gray-600 text-lg">No notifications</p>
          <p className="text-sm text-gray-400 mt-1 max-w-sm mx-auto">
            {filter !== "all" || typeFilter 
              ? "Try changing your filters to see more notifications" 
              : "You're all caught up! New notifications will appear here"}
          </p>
          {(filter !== "all" || typeFilter) && (
            <button
              onClick={() => { setFilter("all"); setTypeFilter(""); }}
              className="mt-6 px-5 py-2.5 rounded-xl bg-amber-50 text-amber-600 text-sm font-semibold hover:bg-amber-100 transition-all duration-200"
            >
              Clear all filters
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((notif, index) => (
            <div key={notif._id} style={{ animationDelay: `${index * 50}ms` }} className="animate-fade-in">
              <NotificationCard notif={notif} onMarkRead={handleMarkRead} />
            </div>
          ))}
        </div>
      )}

      {/* Footer Info */}
      {filtered.length > 0 && (
        <div className="text-center pt-4">
          <p className="text-xs text-gray-400">
            Showing {filtered.length} of {notifications.length} notification{notifications.length !== 1 ? 's' : ''}
          </p>
        </div>
      )}

      <style>{`
        @keyframes fade-in {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fade-in {
          animation: fade-in 0.3s ease-out forwards;
        }
      `}</style>
    </div>
  );
}