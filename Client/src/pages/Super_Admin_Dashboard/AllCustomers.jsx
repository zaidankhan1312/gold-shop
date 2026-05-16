import { useState, useEffect, useCallback, useRef } from "react";
import * as saAPI from "../../services/superAdminApi";

// ─── Helpers ───────────────────────────────────────────────────────────────────

const fmt = (n, digits = 0) =>
  n != null && !isNaN(Number(n))
    ? Number(n).toLocaleString("en-PK", {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      })
    : "—";

const fmtDate = (d) =>
  d
    ? new Date(d).toLocaleDateString("en-PK", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "—";

const fmtDateTime = (d) =>
  d
    ? new Date(d).toLocaleString("en-PK", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "—";

const initials = (name) =>
  name
    ? name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2)
    : "?";

const AVATAR_COLORS = [
  "from-violet-400 to-purple-500",
  "from-blue-400 to-indigo-500",
  "from-emerald-400 to-teal-500",
  "from-rose-400 to-pink-500",
  "from-amber-400 to-yellow-500",
  "from-orange-400 to-red-500",
];
const avatarColor = (name) =>
  AVATAR_COLORS[(name?.charCodeAt(0) ?? 0) % AVATAR_COLORS.length];

// ─── Status configs ────────────────────────────────────────────────────────────

const STATUS_CFG = {
  approved: { label: "Approved", bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200", dot: "bg-emerald-400" },
  pending:  { label: "Pending",  bg: "bg-yellow-50",  text: "text-yellow-700",  border: "border-yellow-200",  dot: "bg-yellow-400" },
  rejected: { label: "Rejected", bg: "bg-red-50",     text: "text-red-600",     border: "border-red-200",     dot: "bg-red-400" },
};

// ─── Icons ─────────────────────────────────────────────────────────────────────

const Ico = ({ d, className = "w-4 h-4" }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
    <path strokeLinecap="round" strokeLinejoin="round" d={d} />
  </svg>
);

const ICONS = {
  refresh:     "M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15",
  search:      "M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0",
  close:       "M6 18L18 6M6 6l12 12",
  alert:       "M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z",
  user:        "M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z",
  phone:       "M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.948V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z",
  mail:        "M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z",
  city:        "M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4",
  flag:        "M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21l-3 6 3 6h-8.5l-1-1H5a2 2 0 00-2 2zm9-13.5V9",
  shield:      "M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z",
  shop:        "M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z M9 22V12h6v10",
  eye:         "M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z",
  chevLeft:    "M15 19l-7-7 7-7",
  chevRight:   "M9 5l7 7-7 7",
  check:       "M5 13l4 4L19 7",
  calendar:    "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z",
  arrowUp:     "M7 11l5-5m0 0l5 5m-5-5v12",
  arrowDown:   "M17 13l-5 5m0 0l-5-5m5 5V6",
  checkCircle: "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z",
};

// ─── Toast ─────────────────────────────────────────────────────────────────────

function Toast({ msg, type, onClose }) {
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(onClose, 4000);
    return () => clearTimeout(t);
  }, [msg, onClose]);
  if (!msg) return null;
  return (
    <div
      className={`fixed bottom-6 right-6 z-[60] flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl text-sm font-semibold max-w-sm
        ${type === "error" ? "bg-red-600 text-white" : "bg-emerald-600 text-white"}`}
      style={{ animation: "slideUp 0.25s ease" }}
    >
      <Ico d={type === "error" ? ICONS.alert : ICONS.check} className="w-4 h-4 shrink-0" />
      <span className="flex-1">{msg}</span>
      <button onClick={onClose} className="opacity-70 hover:opacity-100 text-lg leading-none ml-1">×</button>
    </div>
  );
}

// ─── Status badge ──────────────────────────────────────────────────────────────

function StatusBadge({ status }) {
  const cfg = STATUS_CFG[status] ?? { label: status, bg: "bg-gray-50", text: "text-gray-600", border: "border-gray-200", dot: "bg-gray-400" };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold border ${cfg.bg} ${cfg.text} ${cfg.border}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

// ─── Customer Detail Modal ─────────────────────────────────────────────────────

function CustomerModal({ customer, open, onClose, onStatusChanged }) {
  const [updating, setUpdating] = useState(false);
  const [localCustomer, setLocalCustomer] = useState(customer);
  const overlayRef = useRef(null);

  useEffect(() => { setLocalCustomer(customer); }, [customer]);

  // Escape key
  useEffect(() => {
    if (!open) return;
    const h = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onClose]);

  // Lock body scroll
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  if (!open || !localCustomer) return null;

  const handleStatusChange = async (newStatus) => {
    setUpdating(newStatus);
    try {
      const res = await saAPI.updateCustomerStatus(localCustomer._id, { status: newStatus });
      const updated = res.data?.customer || { ...localCustomer, status: newStatus };
      setLocalCustomer(updated);
      onStatusChanged(updated);
    } catch (err) {
      onStatusChanged(null, err.response?.data?.message || "Failed to update status.");
    } finally {
      setUpdating(false);
    }
  };

  // ── Sub-components ─────────────────────────────────────────────────────────

  const InfoRow = ({ icon, label, value, accent }) =>
    value != null && value !== "" ? (
      <div className="flex items-start gap-3 py-2.5 border-b border-gray-100 last:border-0">
        {icon && (
          <div className="w-7 h-7 rounded-lg bg-white flex items-center justify-center text-gray-400 shrink-0 mt-0.5 border border-gray-100 shadow-sm">
            <Ico d={icon} className="w-3.5 h-3.5" />
          </div>
        )}
        <div className="flex-1 min-w-0">
          <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider leading-none">{label}</p>
          <p className={`text-sm font-semibold mt-1 break-words ${accent ?? "text-gray-800"}`}>{value}</p>
        </div>
      </div>
    ) : null;

  // Always renders (for booleans like isActive, isTrusted, isFlagged)
  const BoolRow = ({ icon, label, isTrue, trueText, falseText, trueAccent = "text-emerald-600", falseAccent = "text-gray-400" }) => (
    <div className="flex items-start gap-3 py-2.5 border-b border-gray-100 last:border-0">
      {icon && (
        <div className="w-7 h-7 rounded-lg bg-white flex items-center justify-center text-gray-400 shrink-0 mt-0.5 border border-gray-100 shadow-sm">
          <Ico d={icon} className="w-3.5 h-3.5" />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider leading-none">{label}</p>
        <p className={`text-sm font-semibold mt-1 ${isTrue ? trueAccent : falseAccent}`}>
          {isTrue ? trueText : falseText}
        </p>
      </div>
    </div>
  );

  const STATUS_BTN = {
    approved: { bg: "bg-emerald-50 hover:bg-emerald-100", text: "text-emerald-700", border: "border-emerald-200" },
    pending:  { bg: "bg-yellow-50 hover:bg-yellow-100",   text: "text-yellow-700",  border: "border-yellow-200" },
    rejected: { bg: "bg-red-50 hover:bg-red-100",         text: "text-red-600",     border: "border-red-200" },
  };

  const availableStatuses = ["pending", "approved", "rejected"].filter(s => s !== localCustomer.status);

  return (
    <div
      ref={overlayRef}
      onClick={(e) => { if (e.target === overlayRef.current) onClose(); }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
      style={{ animation: "fadeIn 0.2s ease" }}
    >
      <div
        className="relative bg-white w-full max-w-2xl rounded-3xl shadow-2xl flex flex-col overflow-hidden max-h-[92vh]"
        style={{ animation: "scaleIn 0.25s cubic-bezier(0.16,1,0.3,1)" }}
      >
        {/* ── Header ── */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className={`w-11 h-11 rounded-2xl bg-linear-to-br ${avatarColor(localCustomer.name)} flex items-center justify-center shrink-0 shadow-md`}>
              <span className="text-white font-black text-sm">{initials(localCustomer.name)}</span>
            </div>
            <div className="min-w-0">
              <p className="font-black text-gray-900 text-base leading-tight truncate">{localCustomer.name}</p>
              <p className="text-xs text-gray-400 truncate">{localCustomer.email}</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-xl hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600 transition shrink-0 ml-3">
            <Ico d={ICONS.close} className="w-4 h-4" />
          </button>
        </div>

        {/* ── Badge strip ── */}
        <div className="px-6 py-3 flex items-center gap-2 flex-wrap border-b border-gray-100 bg-gray-50/50 shrink-0">
          <StatusBadge status={localCustomer.status} />
          {localCustomer.isTrusted && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10px] font-black bg-blue-50 text-blue-700 border border-blue-200">
              <Ico d={ICONS.shield} className="w-3 h-3" /> Trusted
            </span>
          )}
          {localCustomer.isFlagged && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10px] font-black bg-red-50 text-red-700 border border-red-200">
              <Ico d={ICONS.flag} className="w-3 h-3" /> Flagged
            </span>
          )}
          {localCustomer.isActive !== undefined && (
            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10px] font-black border ${
              localCustomer.isActive
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-gray-100 text-gray-500 border-gray-200"
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${localCustomer.isActive ? "bg-emerald-400" : "bg-gray-400"}`} />
              {localCustomer.isActive ? "Active" : "Inactive"}
            </span>
          )}
        </div>

        {/* ── Scrollable body ── */}
        <div className="flex-1 overflow-y-auto">
          <div className="p-6 space-y-5">

            {/* Activity stats */}
            <div className="bg-violet-50 border border-violet-100 rounded-2xl p-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-violet-500 mb-3">System-Wide Activity</p>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: "Total Orders", value: localCustomer.totalOrders ?? 0, color: "text-gray-900" },
                  { label: "Bought",       value: localCustomer.buyOrders  ?? 0, color: "text-blue-700"  },
                  { label: "Sold",         value: localCustomer.sellOrders ?? 0, color: "text-amber-700" },
                ].map(({ label, value, color }) => (
                  <div key={label} className="text-center bg-white rounded-xl py-3.5 shadow-sm border border-violet-100/60">
                    <p className={`text-2xl font-black ${color}`}>{value}</p>
                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wide mt-0.5">{label}</p>
                  </div>
                ))}
              </div>
              {(localCustomer.shopCount > 0 || localCustomer.totalSpent > 0) && (
                <div className="flex items-center justify-between mt-3 pt-3 border-t border-violet-200">
                  {localCustomer.shopCount > 0 && (
                    <span className="text-xs text-gray-500">
                      Traded with <span className="font-black text-violet-700">{localCustomer.shopCount}</span> shop{localCustomer.shopCount !== 1 ? "s" : ""}
                    </span>
                  )}
                  {localCustomer.totalSpent > 0 && (
                    <span className="text-sm font-black text-violet-700 ml-auto">PKR {fmt(localCustomer.totalSpent)}</span>
                  )}
                </div>
              )}
            </div>

            {/* Contact + Account side by side */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

              {/* Contact */}
              <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100">
                <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2">Contact</p>
                <InfoRow icon={ICONS.mail}  label="Email"    value={localCustomer.email} />
                <InfoRow icon={ICONS.phone} label="Phone"    value={localCustomer.phoneNumber} />
                <InfoRow icon={ICONS.phone} label="WhatsApp" value={localCustomer.whatsappNumber} />
                <InfoRow icon={ICONS.city}  label="City"     value={localCustomer.city} />
                <InfoRow icon={ICONS.city}  label="Address"  value={localCustomer.address} />
              </div>

              {/* Account */}
              <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100">
                <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2">Account</p>

                {/* Status text */}
                <div className="flex items-start gap-3 py-2.5 border-b border-gray-100">
                  <div className="w-7 h-7 rounded-lg bg-white flex items-center justify-center text-gray-400 shrink-0 mt-0.5 border border-gray-100 shadow-sm">
                    <Ico d={ICONS.checkCircle} className="w-3.5 h-3.5" />
                  </div>
                  <div className="flex-1">
                    <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">Status</p>
                    <p className={`text-sm font-bold mt-1 uppercase tracking-wide ${
                      localCustomer.status === "approved" ? "text-emerald-600"
                      : localCustomer.status === "rejected" ? "text-red-600"
                      : "text-yellow-600"
                    }`}>{localCustomer.status}</p>
                  </div>
                </div>

                <BoolRow
                  icon={ICONS.checkCircle}
                  label="Active"
                  isTrue={localCustomer.isActive}
                  trueText="Yes"
                  falseText="No"
                  trueAccent="text-emerald-600"
                  falseAccent="text-gray-500"
                />
                <BoolRow
                  icon={ICONS.shield}
                  label="Trusted"
                  isTrue={localCustomer.isTrusted}
                  trueText="Yes — orders auto-approved"
                  falseText="No"
                  trueAccent="text-blue-600"
                  falseAccent="text-gray-500"
                />
                <BoolRow
                  icon={ICONS.flag}
                  label="Flagged"
                  isTrue={localCustomer.isFlagged}
                  trueText="Yes"
                  falseText="No"
                  trueAccent="text-red-600"
                  falseAccent="text-gray-500"
                />
                <InfoRow icon={ICONS.shop}     label="Approved By" value={localCustomer.approvedBy?.shopName} />
                <InfoRow icon={ICONS.calendar} label="Approved At" value={fmtDateTime(localCustomer.approvedAt)} />
                <InfoRow icon={ICONS.calendar} label="Registered"  value={fmtDateTime(localCustomer.createdAt)} />
              </div>
            </div>

            {/* Flag reason */}
            {localCustomer.isFlagged && localCustomer.flagReason && (
              <div className="bg-red-50 border border-red-200 rounded-2xl px-4 py-3.5">
                <div className="flex items-center gap-2 mb-1.5">
                  <Ico d={ICONS.flag} className="w-3.5 h-3.5 text-red-500" />
                  <p className="text-xs font-black text-red-700 uppercase tracking-wide">Flag Reason</p>
                </div>
                <p className="text-sm text-red-600 leading-relaxed">{localCustomer.flagReason}</p>
              </div>
            )}

            {/* Change status */}
            <div className="bg-gray-50 border border-gray-100 rounded-2xl p-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-3">Change Status</p>
              <div className="flex flex-wrap gap-2">
                {availableStatuses.map((s) => {
                  const cfg = STATUS_BTN[s];
                  return (
                    <button
                      key={s}
                      onClick={() => handleStatusChange(s)}
                      disabled={!!updating}
                      className={`px-4 py-2 rounded-xl text-xs font-black border transition disabled:opacity-50 ${cfg.bg} ${cfg.text} ${cfg.border}`}
                    >
                      {updating === s ? (
                        <span className="flex items-center gap-1.5">
                          <span className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                          Updating…
                        </span>
                      ) : (
                        `→ ${s.charAt(0).toUpperCase() + s.slice(1)}`
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes fadeIn  { from { opacity:0 } to { opacity:1 } }
        @keyframes scaleIn { from { opacity:0; transform:scale(0.95) translateY(10px) } to { opacity:1; transform:scale(1) translateY(0) } }
        @keyframes slideUp { from { opacity:0; transform:translateY(12px) } to { opacity:1; transform:translateY(0) } }
      `}</style>
    </div>
  );
}

// ─── Customer Card (mobile) ────────────────────────────────────────────────────

function CustomerCard({ customer, onView }) {
  return (
    <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm hover:shadow-md transition-all duration-200">
      <div className="flex items-start gap-3">
        <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${avatarColor(customer.name)} flex items-center justify-center shrink-0`}>
          <span className="text-white font-black text-sm">{initials(customer.name)}</span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-black text-gray-900 truncate">{customer.name}</p>
            <StatusBadge status={customer.status} />
          </div>
          <p className="text-xs text-gray-400 truncate mt-0.5">{customer.email}</p>
          <p className="text-xs text-gray-400">{customer.phoneNumber}</p>
        </div>
      </div>

      <div className="flex items-center gap-2 mt-3 flex-wrap">
        {customer.buyOrders > 0 && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-black bg-blue-50 text-blue-700 border border-blue-200">
            <Ico d={ICONS.arrowDown} className="w-2.5 h-2.5" /> {customer.buyOrders} buy
          </span>
        )}
        {customer.sellOrders > 0 && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-black bg-amber-50 text-amber-700 border border-amber-200">
            <Ico d={ICONS.arrowUp} className="w-2.5 h-2.5" /> {customer.sellOrders} sell
          </span>
        )}
        {customer.shopCount > 1 && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-black bg-violet-50 text-violet-700 border border-violet-200">
            <Ico d={ICONS.shop} className="w-2.5 h-2.5" /> {customer.shopCount} shops
          </span>
        )}
        {customer.isTrusted && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-black bg-blue-50 text-blue-700 border border-blue-200">
            <Ico d={ICONS.shield} className="w-3 h-3" /> Trusted
          </span>
        )}
        {customer.isFlagged && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-black bg-red-50 text-red-700 border border-red-200">
            <Ico d={ICONS.flag} className="w-3 h-3" /> Flagged
          </span>
        )}
      </div>

      <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-50">
        <div className="flex gap-3 text-xs text-gray-400">
          <span className="font-bold text-gray-700">{customer.totalOrders ?? 0} orders</span>
          {customer.totalSpent > 0 && <span>PKR {fmt(customer.totalSpent)}</span>}
        </div>
        <button
          onClick={() => onView(customer)}
          className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-gray-50 hover:bg-violet-50 hover:text-violet-700 text-gray-500 text-xs font-bold transition"
        >
          <Ico d={ICONS.eye} className="w-3.5 h-3.5" /> View
        </button>
      </div>
    </div>
  );
}

// ─── Dynamic Pagination ────────────────────────────────────────────────────────

function Pagination({ page, pages, total, onChangePage }) {
  if (pages <= 1) return null;

  const buildPages = () => {
    if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
    const result = [];
    result.push(1);
    if (page > 3) result.push("...");
    const start = Math.max(2, page - 1);
    const end   = Math.min(pages - 1, page + 1);
    for (let p = start; p <= end; p++) result.push(p);
    if (page < pages - 2) result.push("...");
    result.push(pages);
    return result;
  };

  return (
    <div className="flex items-center justify-between px-5 py-4 border-t border-gray-100 bg-gray-50/50 shrink-0">
      <p className="text-xs text-gray-400 hidden sm:block">
        Page <span className="font-bold text-gray-600">{page}</span> of <span className="font-bold text-gray-600">{pages}</span>
        {" · "}<span className="font-bold text-gray-600">{fmt(total)}</span> customers
      </p>
      <p className="text-xs text-gray-400 sm:hidden">{page} / {pages}</p>

      <div className="flex items-center gap-1">
        <button
          onClick={() => onChangePage(page - 1)} disabled={page <= 1}
          className="w-8 h-8 rounded-xl border border-gray-200 bg-white flex items-center justify-center text-gray-500 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition shadow-sm"
        >
          <Ico d={ICONS.chevLeft} className="w-4 h-4" />
        </button>

        {buildPages().map((p, i) =>
          p === "..." ? (
            <span key={`d${i}`} className="w-8 h-8 flex items-center justify-center text-gray-300 text-sm select-none">…</span>
          ) : (
            <button
              key={p} onClick={() => onChangePage(p)}
              className={`w-8 h-8 rounded-xl text-xs font-bold transition shadow-sm
                ${p === page ? "bg-violet-500 text-white border border-violet-500" : "border border-gray-200 bg-white text-gray-600 hover:bg-gray-50"}`}
            >
              {p}
            </button>
          )
        )}

        <button
          onClick={() => onChangePage(page + 1)} disabled={page >= pages}
          className="w-8 h-8 rounded-xl border border-gray-200 bg-white flex items-center justify-center text-gray-500 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition shadow-sm"
        >
          <Ico d={ICONS.chevRight} className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

// ─── Main ──────────────────────────────────────────────────────────────────────

export default function AllCustomers() {
  const [customers, setCustomers]   = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError]           = useState("");

  const [status,    setStatus]    = useState("");
  const [isFlagged, setIsFlagged] = useState("");
  const [search,    setSearch]    = useState("");

  const [page,  setPage]  = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const LIMIT = 20;

  const [modalCustomer, setModalCustomer] = useState(null);
  const [modalOpen,     setModalOpen]     = useState(false);
  const [toast, setToast] = useState({ msg: "", type: "success" });
  const showToast = (msg, type = "success") => setToast({ msg, type });

  const [isMobile, setIsMobile] = useState(
    typeof window !== "undefined" ? window.innerWidth < 768 : false
  );
  useEffect(() => {
    const h = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", h);
    return () => window.removeEventListener("resize", h);
  }, []);

  // ── Fetch ──────────────────────────────────────────────────────────────────
  const fetchCustomers = useCallback(async (isRefresh = false, pg = page) => {
    setError("");
    isRefresh ? setRefreshing(true) : setLoading(true);
    try {
      const params = { page: pg, limit: LIMIT };
      if (status)               params.status    = status;
      if (isFlagged === "true") params.isFlagged = "true";
      const res = await saAPI.getCustomers(params);
      const d = res.data ?? res;
      setCustomers(d.customers ?? []);
      setTotal(d.total ?? 0);
      setPages(d.pages ?? 1);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load customers.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, status, isFlagged]);

  useEffect(() => { fetchCustomers(); }, [fetchCustomers]);

  const handleFilter = (key, val) => {
    setPage(1);
    if (key === "status")    setStatus(val);
    if (key === "isFlagged") setIsFlagged(val);
  };

  const changePage = (p) => {
    if (p < 1 || p > pages) return;
    setPage(p);
    fetchCustomers(false, p);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleStatusChanged = (updatedCustomer, errorMsg) => {
    if (errorMsg) { showToast(errorMsg, "error"); return; }
    setCustomers((prev) =>
      prev.map((c) => (c._id === updatedCustomer._id ? { ...c, status: updatedCustomer.status } : c))
    );
    showToast(`Status updated to ${updatedCustomer.status}.`);
  };

  const filtered = customers.filter((c) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      c.name?.toLowerCase().includes(q) ||
      c.email?.toLowerCase().includes(q) ||
      c.phoneNumber?.includes(q) ||
      c.city?.toLowerCase().includes(q) ||
      c.approvedBy?.shopName?.toLowerCase().includes(q)
    );
  });

  const counts = {
    total,
    approved: customers.filter((c) => c.status === "approved").length,
    pending:  customers.filter((c) => c.status === "pending").length,
    flagged:  customers.filter((c) => c.isFlagged).length,
  };

  // ── Guards ─────────────────────────────────────────────────────────────────
  if (loading)
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="relative w-12 h-12">
          <div className="absolute inset-0 rounded-full border-2 border-violet-100" />
          <div className="absolute inset-0 rounded-full border-2 border-t-violet-500 animate-spin" />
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
          <p className="font-black text-gray-900 text-lg">Failed to load customers</p>
          <p className="text-sm text-gray-500 mt-1">{error}</p>
        </div>
        <button onClick={() => fetchCustomers()} className="px-5 py-2.5 bg-violet-500 hover:bg-violet-600 text-white text-sm font-bold rounded-xl transition">
          Try Again
        </button>
      </div>
    );

  return (
    <>
      <div className="space-y-5 pb-12">

        {/* ── Header ── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black text-gray-900 tracking-tight">All Customers</h1>
            <p className="text-sm text-gray-500 mt-0.5">
              Every registered customer across all shops — <span className="font-bold text-gray-700">{fmt(total)}</span> total
            </p>
          </div>
          <button
            onClick={() => fetchCustomers(true)}
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-sm font-semibold text-gray-700 shadow-sm transition disabled:opacity-50 self-start sm:self-auto shrink-0"
          >
            <Ico d={ICONS.refresh} className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
        </div>

        {/* ── Stats strip ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { key: "status:approved", label: "Approved", count: counts.approved, color: "text-emerald-700", bg: "bg-emerald-50 border-emerald-200", active: status === "approved" },
            { key: "status:pending",  label: "Pending",  count: counts.pending,  color: "text-yellow-700", bg: "bg-yellow-50 border-yellow-200",   active: status === "pending"  },
            { key: "flag:true",       label: "Flagged",  count: counts.flagged,  color: "text-red-700",    bg: "bg-red-50 border-red-200",          active: isFlagged === "true"  },
            { key: "total",           label: "Total",    count: fmt(total),      color: "text-violet-700", bg: "bg-violet-50 border-violet-200",    active: false                 },
          ].map(({ key, label, count, color, bg, active }) => (
            <button
              key={key}
              onClick={() => {
                if (key === "status:approved") handleFilter("status", status === "approved" ? "" : "approved");
                else if (key === "status:pending") handleFilter("status", status === "pending" ? "" : "pending");
                else if (key === "flag:true") handleFilter("isFlagged", isFlagged === "true" ? "" : "true");
              }}
              className={`rounded-2xl border px-4 py-3.5 text-center transition hover:shadow-sm cursor-pointer
                ${active ? bg + " shadow-sm" : "bg-white border-gray-100 hover:border-gray-200"}`}
            >
              <p className={`text-2xl font-black ${active ? color : "text-gray-900"}`}>{count}</p>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-0.5">{label}</p>
            </button>
          ))}
        </div>

        {/* ── Search + filters ── */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1 min-w-0">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
              <Ico d={ICONS.search} className="w-4 h-4" />
            </span>
            <input
              type="text" value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email, phone, city, shop…"
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-violet-400 focus:border-transparent transition placeholder-gray-300"
            />
          </div>
          <select
            value={status} onChange={(e) => handleFilter("status", e.target.value)}
            className="px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-violet-400 transition shrink-0"
          >
            <option value="">All Statuses</option>
            <option value="approved">Approved</option>
            <option value="pending">Pending</option>
            <option value="rejected">Rejected</option>
          </select>
          <select
            value={isFlagged} onChange={(e) => handleFilter("isFlagged", e.target.value)}
            className="px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-violet-400 transition shrink-0"
          >
            <option value="">All Customers</option>
            <option value="true">Flagged Only</option>
          </select>
          {(status || isFlagged || search) && (
            <button
              onClick={() => { setStatus(""); setIsFlagged(""); setSearch(""); setPage(1); }}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-semibold text-gray-500 hover:bg-gray-50 transition shrink-0"
            >
              <Ico d={ICONS.close} className="w-3.5 h-3.5" /> Clear
            </button>
          )}
        </div>

        {/* ── Content ── */}
        {filtered.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-gray-100 shadow-sm">
            <div className="w-16 h-16 rounded-3xl bg-gray-50 flex items-center justify-center mx-auto mb-4 text-gray-200 p-4">
              <Ico d={ICONS.user} className="w-full h-full" />
            </div>
            <p className="font-bold text-gray-600">
              {search || status || isFlagged ? "No customers match your filters" : "No customers yet"}
            </p>
            <p className="text-sm text-gray-400 mt-1">
              {search || status || isFlagged ? "Try adjusting your filters" : "Customers will appear here once they register"}
            </p>
          </div>
        ) : isMobile ? (
          <div className="space-y-3">
            {filtered.map((c) => (
              <CustomerCard key={c._id} customer={c} onView={(x) => { setModalCustomer(x); setModalOpen(true); }} />
            ))}
            {pages > 1 && (
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <Pagination page={page} pages={pages} total={total} onChangePage={changePage} />
              </div>
            )}
          </div>
        ) : (
          /* ── Desktop table ──
             The outer div has overflow-hidden to prevent page scroll.
             The inner div has overflow-x-auto for table scrolling.
             This keeps the table contained within the content area. */
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm" style={{ minWidth: "860px" }}>
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    {["Customer", "Contact", "Status", "Buy", "Sell", "Total Orders", "Shops", "Volume", "Registered", ""].map((h, i) => (
                      <th key={i} className="text-left px-5 py-3.5 text-xs font-bold uppercase tracking-widest text-gray-400 whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filtered.map((c) => (
                    <tr
                      key={c._id}
                      className="hover:bg-gray-50/60 transition-colors group cursor-pointer"
                      onClick={() => { setModalCustomer(c); setModalOpen(true); }}
                    >
                      {/* Customer */}
                      <td className="px-5 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${avatarColor(c.name)} flex items-center justify-center shrink-0`}>
                            <span className="text-white font-black text-xs">{initials(c.name)}</span>
                          </div>
                          <div className="min-w-0">
                            <p className="font-black text-gray-900 text-sm leading-tight">{c.name}</p>
                            <p className="text-xs text-gray-400 truncate max-w-[140px]">{c.email}</p>
                          </div>
                        </div>
                      </td>
                      {/* Contact */}
                      <td className="px-5 py-4 whitespace-nowrap">
                        <p className="text-sm text-gray-700 font-medium">{c.phoneNumber ?? "—"}</p>
                        {c.city && <p className="text-xs text-gray-400">{c.city}</p>}
                      </td>
                      {/* Status */}
                      <td className="px-5 py-4">
                        <div className="flex flex-col gap-1">
                          <StatusBadge status={c.status} />
                          {c.isTrusted && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-black bg-blue-50 text-blue-700 border border-blue-200 w-fit whitespace-nowrap">
                              <Ico d={ICONS.shield} className="w-3 h-3" /> Trusted
                            </span>
                          )}
                          {c.isFlagged && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-black bg-red-50 text-red-700 border border-red-200 w-fit whitespace-nowrap">
                              <Ico d={ICONS.flag} className="w-3 h-3" /> Flagged
                            </span>
                          )}
                        </div>
                      </td>
                      {/* Buy */}
                      <td className="px-5 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <Ico d={ICONS.arrowDown} className="w-3.5 h-3.5 text-blue-400" />
                          <span className="text-sm font-black text-blue-700">{c.buyOrders ?? 0}</span>
                        </div>
                      </td>
                      {/* Sell */}
                      <td className="px-5 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <Ico d={ICONS.arrowUp} className="w-3.5 h-3.5 text-amber-400" />
                          <span className="text-sm font-black text-amber-700">{c.sellOrders ?? 0}</span>
                        </div>
                      </td>
                      {/* Total Orders */}
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span className="text-sm font-black text-gray-900">{c.totalOrders ?? 0}</span>
                      </td>
                      {/* Shops */}
                      <td className="px-5 py-4 whitespace-nowrap">
                        {c.shopCount > 0
                          ? <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-bold bg-violet-50 text-violet-700 border border-violet-200">
                              <Ico d={ICONS.shop} className="w-3 h-3" /> {c.shopCount}
                            </span>
                          : <span className="text-gray-300">—</span>
                        }
                      </td>
                      {/* Volume */}
                      <td className="px-5 py-4 whitespace-nowrap">
                        {c.totalSpent > 0
                          ? <p className="text-sm font-bold text-violet-600">PKR {fmt(c.totalSpent)}</p>
                          : <span className="text-gray-300">—</span>
                        }
                      </td>
                      {/* Registered */}
                      <td className="px-5 py-4 whitespace-nowrap text-xs text-gray-400">
                        {fmtDate(c.createdAt)}
                      </td>
                      {/* Actions — always visible, no hover needed */}
                      <td className="px-5 py-4 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => { setModalCustomer(c); setModalOpen(true); }}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-50 hover:bg-violet-100 text-violet-700 text-xs font-bold transition"
                        >
                          <Ico d={ICONS.eye} className="w-3.5 h-3.5" /> View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination page={page} pages={pages} total={total} onChangePage={changePage} />
          </div>
        )}

        {filtered.length > 0 && (
          <p className="text-xs text-gray-400 text-center">
            Showing <span className="font-bold text-gray-600">{filtered.length}</span> of{" "}
            <span className="font-bold text-gray-600">{total}</span> customer{total !== 1 ? "s" : ""}
          </p>
        )}
      </div>

      <CustomerModal
        open={modalOpen}
        customer={modalCustomer}
        onClose={() => setModalOpen(false)}
        onStatusChanged={handleStatusChanged}
      />

      <Toast
        msg={toast.msg}
        type={toast.type}
        onClose={() => setToast({ msg: "", type: "success" })}
      />
    </>
  );
}