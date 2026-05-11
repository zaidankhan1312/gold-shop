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
    <div className={`relative rounded-2xl border transition-all duration-200 overflow-hidden
      ${isUnread
        ? "bg-white border-amber-200 shadow-sm hover:shadow-md"
        : "bg-gray-50/60 border-gray-100 hover:border-gray-200"
      }`}
    >
      {/* Unread indicator bar */}
      {isUnread && (
        <div className="absolute left-0 top-0 bottom-0 w-1 bg-amber-400 rounded-l-2xl" />
      )}

      <div className={`flex items-start gap-4 p-4 ${isUnread ? "pl-5" : ""}`}>
        {/* Icon */}
        <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${cfg.bg} ${cfg.border}`}>
          <Ico d={cfg.icon} className={`w-5 h-5 ${cfg.text}`} />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 mb-1">
            <div className="flex items-center gap-2 flex-wrap">
              <p className={`text-sm font-black ${isUnread ? "text-gray-900" : "text-gray-600"}`}>
                {notif.title}
              </p>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${cfg.bg} ${cfg.text} ${cfg.border}`}>
                {cfg.label}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[10px] text-gray-400 whitespace-nowrap">{timeAgo(notif.createdAt)}</span>
              {isUnread && (
                <button
                  onClick={() => onMarkRead(notif._id)}
                  title="Mark as read"
                  className="w-6 h-6 rounded-lg bg-emerald-50 hover:bg-emerald-100 flex items-center justify-center text-emerald-600 transition"
                >
                  <Ico d={ICONS.check} className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
          <p className={`text-sm leading-relaxed ${isUnread ? "text-gray-700" : "text-gray-400"}`}>
            {notif.message}
          </p>
          <p className="text-[10px] text-gray-400 mt-1.5">{fullDate(notif.createdAt)}</p>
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
      // silent fail — UI stays consistent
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
      <div className="flex items-center justify-center min-h-96">
        <div className="relative w-12 h-12">
          <div className="absolute inset-0 rounded-full border-2 border-amber-100" />
          <div className="absolute inset-0 rounded-full border-2 border-t-amber-500 animate-spin" />
        </div>
      </div>
    );

  if (error)
    return (
      <div className="flex flex-col items-center justify-center min-h-96 gap-4 text-center">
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
    <div className="space-y-6 pb-12 max-w-3xl">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-10 h-10 rounded-2xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600">
              <Ico d={ICONS.bell} className="w-5 h-5" />
            </div>
            {unreadCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-500 text-white text-[10px] font-black flex items-center justify-center shadow">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </div>
          <div>
            <h1 className="text-2xl font-black text-gray-900 tracking-tight">Notifications</h1>
            <p className="text-sm text-gray-500 mt-0.5">
              {unreadCount > 0 ? `${unreadCount} unread · ` : ""}{notifications.length} total
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              disabled={markingAll}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-sm font-bold transition disabled:opacity-50"
            >
              <Ico d={ICONS.checkAll} className="w-4 h-4" />
              {markingAll ? "Marking…" : "Mark all read"}
            </button>
          )}
          <button
            onClick={() => fetchNotifications(true)}
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-sm font-semibold text-gray-700 shadow-sm transition disabled:opacity-50"
          >
            <Ico d={ICONS.refresh} className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
        </div>
      </div>

      {/* Stats strip */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { key: "all",    label: "Total",  count: notifications.length,                        color: "text-gray-900",    bg: "bg-white border-gray-200"          },
          { key: "unread", label: "Unread", count: unreadCount,                                  color: "text-amber-700",   bg: "bg-amber-50 border-amber-200"       },
          { key: "read",   label: "Read",   count: notifications.length - unreadCount,           color: "text-emerald-700", bg: "bg-emerald-50 border-emerald-200"   },
        ].map(({ key, label, count, color, bg }) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`rounded-2xl border px-4 py-3 text-center transition hover:shadow-sm
              ${filter === key ? bg + " shadow-sm" : "bg-white border-gray-100 hover:border-gray-200"}`}
          >
            <p className={`text-2xl font-black ${filter === key ? color : "text-gray-900"}`}>{count}</p>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-0.5">{label}</p>
          </button>
        ))}
      </div>

      {/* Filter row */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setTypeFilter("")}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition border
            ${!typeFilter ? "bg-gray-900 text-white border-gray-900" : "bg-white border-gray-200 text-gray-500 hover:border-gray-300"}`}
        >
          All Types
        </button>
        {types.map((type) => {
          const cfg = TYPE_CONFIG[type] ?? TYPE_CONFIG.default;
          return (
            <button
              key={type}
              onClick={() => setTypeFilter(typeFilter === type ? "" : type)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition border
                ${typeFilter === type ? `${cfg.bg} ${cfg.text} ${cfg.border}` : "bg-white border-gray-200 text-gray-500 hover:border-gray-300"}`}
            >
              {cfg.label}
            </button>
          );
        })}
      </div>

      {/* Notification list */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-gray-100 shadow-sm">
          <div className="w-16 h-16 rounded-3xl bg-gray-50 flex items-center justify-center mx-auto mb-4 text-gray-200 p-4">
            <Ico d={ICONS.bell} className="w-full h-full" />
          </div>
          <p className="font-bold text-gray-600">
            {filter !== "all" || typeFilter ? "No notifications match your filter" : "No notifications yet"}
          </p>
          <p className="text-sm text-gray-400 mt-1">
            {filter !== "all" || typeFilter
              ? "Try changing the filter above"
              : "Price updates, orders, and customer alerts will appear here"}
          </p>
          {(filter !== "all" || typeFilter) && (
            <button
              onClick={() => { setFilter("all"); setTypeFilter(""); }}
              className="mt-4 px-4 py-2 rounded-xl border border-gray-200 bg-white text-sm font-semibold text-gray-600 hover:bg-gray-50 transition"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((notif) => (
            <NotificationCard
              key={notif._id}
              notif={notif}
              onMarkRead={handleMarkRead}
            />
          ))}
        </div>
      )}

      {filtered.length > 0 && (
        <p className="text-xs text-gray-400 text-center">
          Showing {filtered.length} of {notifications.length} notification{notifications.length !== 1 ? "s" : ""}
        </p>
      )}
    </div>
  );
}