// pages/Super_Admin_Dashboard/AdminManagement.jsx
import { useState, useEffect, useCallback, useRef } from "react";
import * as saAPI from "../../services/superAdminApi";

// ─── Helpers ──────────────────────────────────────────────────────────────────
const fmt = (n, digits = 0) =>
  n != null && !isNaN(Number(n))
    ? Number(n).toLocaleString("en-PK", { minimumFractionDigits: digits, maximumFractionDigits: digits })
    : "—";

const initials = (name) =>
  name ? name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2) : "?";

const AVATAR_PALETTES = [
  { from: "#F59E0B", to: "#D97706" },
  { from: "#3B82F6", to: "#2563EB" },
  { from: "#10B981", to: "#059669" },
  { from: "#EC4899", to: "#DB2777" },
  { from: "#8B5CF6", to: "#7C3AED" },
  { from: "#EF4444", to: "#DC2626" },
  { from: "#06B6D4", to: "#0891B2" },
  { from: "#84CC16", to: "#65A30D" },
];

const avatarPalette = (name) =>
  AVATAR_PALETTES[(name?.charCodeAt(0) ?? 0) % AVATAR_PALETTES.length];

const CURRENCY_META = {
  USD: { flag: "🇺🇸", symbol: "$", name: "US Dollar" },
  SAR: { flag: "🇸🇦", symbol: "﷼", name: "Saudi Riyal" },
  AED: { flag: "🇦🇪", symbol: "د.إ", name: "UAE Dirham" },
  EUR: { flag: "🇪🇺", symbol: "€", name: "Euro" },
  GBP: { flag: "🇬🇧", symbol: "£", name: "British Pound" },
};

const validatePhone = (v) => {
  if (!v) return "Phone number is required";
  const d = v.replace(/\D/g, "");
  if (!d) return "Phone number is required";
  if (d.startsWith("92") && d.length !== 12) return "Enter 12 digits with 92 prefix";
  if (d.startsWith("0") && d.length !== 11) return "Enter 11 digits starting with 0";
  if (!d.startsWith("92") && !d.startsWith("0") && d.length !== 10) return "Enter complete number";
  return "";
};

const validateWhatsApp = (v) => {
  if (!v) return "";
  const d = v.replace(/\D/g, "");
  if (d.length < 10) return "Enter complete 10-digit number";
  if (d.length > 10) return "Maximum 10 digits";
  return "";
};

// ─── Icons ────────────────────────────────────────────────────────────────────
const Icon = ({ path, size = 16, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d={path} />
  </svg>
);

const I = {
  plus:    "M12 5v14M5 12h14",
  edit:    "M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z",
  trash:   "M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6",
  search:  "M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z",
  refresh: "M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15",
  shop:    "M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2zM9 22V12h6v10",
  close:   "M18 6L6 18M6 6l12 12",
  check:   "M20 6L9 17l-5-5",
  eye:     "M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 9a3 3 0 100 6 3 3 0 000-6z",
  eyeOff:  "M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19M1 1l22 22",
  alert:   "M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0zM12 9v4M12 17h.01",
  phone:   "M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z",
  mail:    "M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2zM22 6l-10 7L2 6",
  city:    "M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2zM9 22V12h6v10M15 2h4a1 1 0 011 1v4",
  lock:    "M19 11H5a2 2 0 00-2 2v7a2 2 0 002 2h14a2 2 0 002-2v-7a2 2 0 00-2-2zM17 11V7a5 5 0 00-10 0v4",
  mapPin:  "M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0zM12 7a3 3 0 100 6 3 3 0 000-6z",
  sort:    "M3 6h18M7 12h10M11 18h2",
  sortAZ:  "M3 6h10M3 12h7M3 18h4M17 4v16M14 7l3-3 3 3",
  sortZA:  "M3 6h10M3 12h7M3 18h4M17 20V4M14 17l3 3 3-3",
  chevL:   "M15 18l-6-6 6-6",
  chevR:   "M9 18l6-6-6-6",
  bars:    "M4 6h16M4 12h16M4 18h16",
  tag:     "M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82zM7 7h.01",
  star:    "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z",
  chart:   "M18 20V10M12 20V4M6 20v-6",
  users:   "M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 7a4 4 0 100 8 4 4 0 000-8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75",
};

// ─── Toast ────────────────────────────────────────────────────────────────────
function Toast({ toasts, removeToast }) {
  return (
    <div className="fixed bottom-6 right-4 left-4 sm:left-auto sm:right-6 z-100 flex flex-col gap-2.5 max-w-sm sm:ml-auto pointer-events-none">
      {toasts.map((t) => (
        <div key={t.id}
          className={`pointer-events-auto flex items-start gap-3.5 px-5 py-4 rounded-2xl shadow-2xl text-sm font-semibold animate-slideUp
            ${t.type === "error" ? "bg-red-600 text-white" : t.type === "warning" ? "bg-amber-500 text-white" : "bg-gray-900 text-white"}`}>
          <div className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 mt-0.5
            ${t.type === "error" ? "bg-red-500" : t.type === "warning" ? "bg-amber-400" : "bg-emerald-600"}`}>
            <Icon path={t.type === "error" ? I.alert : I.check} size={13} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-bold leading-snug">{t.title}</p>
            {t.msg && <p className="text-xs mt-0.5 opacity-80 leading-snug">{t.msg}</p>}
          </div>
          <button onClick={() => removeToast(t.id)} className="opacity-60 hover:opacity-100 transition shrink-0 mt-0.5">
            <Icon path={I.close} size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}

function useToast() {
  const [toasts, setToasts] = useState([]);
  const add = useCallback((title, msg = "", type = "success") => {
    const id = Date.now() + Math.random();
    setToasts(t => [...t, { id, title, msg, type }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4500);
  }, []);
  const remove = useCallback((id) => setToasts(t => t.filter(x => x.id !== id)), []);
  return { toasts, add, remove };
}

// ─── Confirm dialog ───────────────────────────────────────────────────────────
function ConfirmDialog({ open, title, message, confirmLabel, variant, onConfirm, onCancel, loading }) {
  if (!open) return null;
  const isDestructive = variant === "danger";
  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-xs overflow-hidden animate-slideUp">
        <div className={`h-1 w-full ${isDestructive ? "bg-gradient-to-r from-red-500 to-rose-400" : "bg-gradient-to-r from-emerald-500 to-teal-400"}`} />
        <div className="p-5 space-y-4">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center mx-auto ${isDestructive ? "bg-red-50" : "bg-emerald-50"}`}>
            <Icon path={I.alert} size={20} className={isDestructive ? "text-red-500" : "text-emerald-600"} />
          </div>
          <div className="text-center space-y-1.5">
            <p className="font-black text-gray-900 text-base leading-tight">{title}</p>
            <p className="text-xs text-gray-500 leading-relaxed">{message}</p>
          </div>
          <div className="flex gap-2.5">
            <button onClick={onCancel}
              className="flex-1 py-2.5 border-2 border-gray-200 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-50 hover:border-gray-300 transition-all">
              Cancel
            </button>
            <button onClick={onConfirm} disabled={loading}
              className={`flex-1 py-2.5 rounded-xl text-xs font-black text-white transition-all disabled:opacity-60 shadow-sm
                ${isDestructive ? "bg-red-600 hover:bg-red-700 shadow-red-200" : "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200"}`}>
              {loading ? (
                <span className="flex items-center justify-center gap-1.5">
                  <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Please wait…
                </span>
              ) : confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Form field components ────────────────────────────────────────────────────
function FieldLabel({ children, required }) {
  return (
    <label className="text-[10px] font-black uppercase tracking-[0.18em] text-gray-400 flex items-center gap-1">
      {children}
      {required && <span className="text-red-400 text-xs">*</span>}
    </label>
  );
}

function FieldError({ error }) {
  if (!error) return null;
  return (
    <p className="flex items-center gap-1.5 text-xs text-red-500 font-semibold">
      <Icon path={I.alert} size={11} />
      {error}
    </p>
  );
}

function Field({ label, required, error, hint, icon, children }) {
  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel required={required}>{label}</FieldLabel>
      <div className={`relative flex items-center rounded-xl border-2 bg-white transition-all duration-200 min-h-[46px]
        ${error ? "border-red-400 bg-red-50/20" : "border-gray-200 focus-within:border-amber-400 focus-within:shadow-[0_0_0_3px_rgba(251,191,36,0.12)]"}`}>
        {icon && (
          <span className="absolute left-3.5 text-gray-400 pointer-events-none shrink-0">
            <Icon path={icon} size={15} />
          </span>
        )}
        <div className={`w-full ${icon ? "pl-10" : ""}`}>{children}</div>
      </div>
      {error ? <FieldError error={error} /> : hint && <p className="text-[11px] text-gray-400 leading-relaxed">{hint}</p>}
    </div>
  );
}

function TextInput({ label, icon, error, hint, required, className = "", ...props }) {
  return (
    <Field label={label} icon={icon} error={error} hint={hint} required={required}>
      <input {...props}
        className={`w-full py-3 pr-4 bg-transparent text-sm font-semibold text-gray-900 focus:outline-none placeholder:text-gray-300 rounded-xl ${className}`} />
    </Field>
  );
}

function PasswordInput({ label, value, onChange, error, placeholder, required }) {
  const [show, setShow] = useState(false);
  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel required={required}>{label}</FieldLabel>
      <div className={`relative flex items-center rounded-xl border-2 bg-white transition-all duration-200
        ${error ? "border-red-400 bg-red-50/20" : "border-gray-200 focus-within:border-amber-400 focus-within:shadow-[0_0_0_3px_rgba(251,191,36,0.12)]"}`}>
        <span className="absolute left-3.5 text-gray-400 pointer-events-none">
          <Icon path={I.lock} size={15} />
        </span>
        <input type={show ? "text" : "password"} value={value} onChange={onChange} placeholder={placeholder}
          className="w-full pl-10 pr-11 py-3 bg-transparent text-sm font-semibold text-gray-900 focus:outline-none placeholder:text-gray-300 rounded-xl" />
        <button type="button" onClick={() => setShow(s => !s)}
          className="absolute right-3 text-gray-400 hover:text-gray-600 transition p-1">
          <Icon path={show ? I.eyeOff : I.eye} size={15} />
        </button>
      </div>
      {error && <FieldError error={error} />}
    </div>
  );
}

function PhoneField({ label, value, onChange, error, required }) {
  const [display, setDisplay] = useState("");

  useEffect(() => {
    if (!value) { setDisplay(""); return; }
    const d = value.replace(/\D/g, "");
    if (d.startsWith("92")) setDisplay("+92 " + d.slice(2).replace(/(\d{3})(\d{3})(\d{4})/, "$1 $2 $3"));
    else setDisplay(d.replace(/(\d{4})(\d{3})(\d{4})/, "$1 $2 $3"));
  }, [value]);

  const handle = (e) => {
    const raw = e.target.value;
    let digits = raw.replace(/\D/g, "");
    digits = digits.slice(0, 11);
    setDisplay(raw.replace(/[^\d\s+]/g, ""));
    onChange(digits);
  };

  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel required={required}>{label}</FieldLabel>
      <div className={`relative flex items-center rounded-xl border-2 bg-white transition-all duration-200
        ${error ? "border-red-400 bg-red-50/20" : "border-gray-200 focus-within:border-amber-400 focus-within:shadow-[0_0_0_3px_rgba(251,191,36,0.12)]"}`}>
        <span className="absolute left-3.5 text-gray-400 pointer-events-none">
          <Icon path={I.phone} size={15} />
        </span>
        <input type="text" inputMode="tel" value={display} onChange={handle}
          onBlur={() => { const d = (display || "").replace(/\D/g, ""); if (d.startsWith("92")) setDisplay("+92 " + d.slice(2)); }}
          onFocus={() => setDisplay((display || "").replace(/\D/g, ""))}
          placeholder="03XX XXXXXXX" maxLength={13}
          className="w-full pl-10 pr-4 py-3 bg-transparent text-sm font-semibold text-gray-900 focus:outline-none placeholder:text-gray-300 rounded-xl" />
      </div>
      {error ? <FieldError error={error} /> : <p className="text-[11px] text-gray-400">Format: 03XX XXXXXXX</p>}
    </div>
  );
}

function WhatsAppField({ label, value, onChange, error, required }) {
  const [display, setDisplay] = useState("");

  useEffect(() => {
    if (!value) { setDisplay(""); return; }
    const d = value.replace(/\D/g, "").slice(0, 10);
    setDisplay(d.replace(/(\d{3})(\d{3})(\d{4})/, "$1 $2 $3"));
  }, [value]);

  const handle = (e) => {
    let d = e.target.value.replace(/\D/g, "").slice(0, 10);
    setDisplay(d);
    onChange(d);
  };

  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel required={required}>{label}</FieldLabel>
      <div className={`relative flex items-center rounded-xl border-2 bg-white transition-all duration-200
        ${error ? "border-red-400 bg-red-50/20" : "border-gray-200 focus-within:border-amber-400 focus-within:shadow-[0_0_0_3px_rgba(251,191,36,0.12)]"}`}>
        <span className="absolute left-3.5 text-gray-400 pointer-events-none">
          <Icon path={I.phone} size={15} />
        </span>
        <span className="pl-10 text-sm font-black text-gray-500 select-none pointer-events-none whitespace-nowrap">+92</span>
        <input type="text" inputMode="numeric" value={display} onChange={handle}
          onBlur={() => { if (display) { const d = display.replace(/\D/g, ""); setDisplay(d.replace(/(\d{3})(\d{3})(\d{4})/, "$1 $2 $3")); } }}
          onFocus={() => setDisplay(display.replace(/\D/g, ""))}
          placeholder="3XX XXXXXXX" maxLength={13}
          className="w-full pl-1.5 pr-4 py-3 bg-transparent text-sm font-semibold text-gray-900 focus:outline-none placeholder:text-gray-300 rounded-xl" />
      </div>
      {error ? <FieldError error={error} /> : <p className="text-[11px] text-gray-400">+92 prefix auto-added · Enter 10 digits</p>}
    </div>
  );
}

function SectionDivider({ children, color = "amber" }) {
  const colors = {
    amber: "bg-amber-400",
    blue:  "bg-blue-500",
    emerald: "bg-emerald-500",
    violet: "bg-violet-500",
    gray:  "bg-gray-400",
  };
  return (
    <div className="flex items-center gap-3 mb-5">
      <span className={`w-2 h-2 rounded-full ${colors[color]} shrink-0`} />
      <p className="text-[10px] font-black uppercase tracking-[0.22em] text-gray-400 whitespace-nowrap">{children}</p>
      <div className="flex-1 h-px bg-gray-100" />
    </div>
  );
}

// ─── Admin Avatar ─────────────────────────────────────────────────────────────
function Avatar({ admin, size = 48 }) {
  const p = avatarPalette(admin.name);
  return admin.shopLogo ? (
    <img src={admin.shopLogo} alt={admin.shopName}
      className="rounded-2xl object-cover border border-gray-100 shrink-0"
      style={{ width: size, height: size }} />
  ) : (
    <div className="rounded-2xl flex items-center justify-center shrink-0 shadow-sm"
      style={{ width: size, height: size, background: `linear-gradient(135deg, ${p.from}, ${p.to})` }}>
      <span className="text-white font-black" style={{ fontSize: size * 0.29 }}>{initials(admin.name)}</span>
    </div>
  );
}

// ─── StatusBadge ─────────────────────────────────────────────────────────────
function StatusBadge({ active, small }) {
  return (
    <span className={`inline-flex items-center gap-1.5 font-black rounded-xl border
      ${small ? "text-[9px] px-2 py-1" : "text-[10px] px-2.5 py-1.5"}
      ${active ? "bg-emerald-50 border-emerald-200 text-emerald-700" : "bg-red-50 border-red-200 text-red-600"}`}>
      <span className={`rounded-full ${small ? "w-1.5 h-1.5" : "w-2 h-2"} ${active ? "bg-emerald-400 animate-pulse" : "bg-red-400"}`} />
      {active ? "Active" : "Inactive"}
    </span>
  );
}

// ─── CREATE / EDIT MODAL ──────────────────────────────────────────────────────
const EMPTY = {
  name: "", email: "", password: "", shopName: "",
  phoneNumber: "", whatsappNumber: "", address: "", city: "", isActive: true,
};

function AdminFormModal({ open, admin, onClose, onSaved, toast }) {
  const isEdit = !!admin;
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [touched, setTouched] = useState({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setTouched({});
    setForm(isEdit && admin ? {
      name: admin.name ?? "", email: admin.email ?? "", password: "",
      shopName: admin.shopName ?? "", phoneNumber: admin.phoneNumber ?? "",
      whatsappNumber: admin.whatsappNumber ?? "", address: admin.address ?? "",
      city: admin.city ?? "", isActive: admin.isActive ?? true,
    } : EMPTY);
  }, [open, admin?._id]);

  const validateOne = (k, v) => {
    const s = typeof v === "string" ? v.trim() : v;
    if (k === "name")         { if (!s) return "Full name is required"; if (String(v).trim().length < 2) return "Minimum 2 characters"; }
    if (k === "email")        { if (!s) return "Email is required"; if (!/\S+@\S+\.\S+/.test(v)) return "Enter a valid email"; }
    if (k === "password")     { if (!isEdit && !v) return "Password is required"; if (v && String(v).length < 8) return "Minimum 8 characters"; }
    if (k === "shopName")     { if (!s) return "Shop name is required"; if (String(v).trim().length < 2) return "Minimum 2 characters"; }
    if (k === "phoneNumber")  return validatePhone(v);
    if (k === "whatsappNumber") return validateWhatsApp(v);
    return "";
  };

  const set = (k) => (e) => {
    const val = e && e.target !== undefined ? (e.target.type === "checkbox" ? e.target.checked : e.target.value) : e;
    setForm(f => ({ ...f, [k]: val }));
    setTouched(t => ({ ...t, [k]: true }));
    const err = validateOne(k, val);
    setErrors(e => ({ ...e, [k]: err }));
  };

  const blur = (k) => () => {
    setTouched(t => ({ ...t, [k]: true }));
    const err = validateOne(k, form[k]);
    setErrors(e => ({ ...e, [k]: err }));
  };

  const validate = () => {
    const all = {};
    Object.keys(EMPTY).forEach(k => {
      if (k === "isActive") return;
      if (k === "password" && isEdit && !form.password) return;
      const err = validateOne(k, form[k]);
      if (err) all[k] = err;
    });
    setErrors(all);
    setTouched(Object.fromEntries(Object.keys(EMPTY).map(k => [k, true])));
    return !Object.keys(all).length;
  };

  const submit = async () => {
    if (!validate()) {
      toast.add("Validation failed", "Please fix all errors before saving.", "error");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(), email: form.email.trim(),
        shopName: form.shopName.trim(),
        phoneNumber: form.phoneNumber || undefined,
        whatsappNumber: form.whatsappNumber || undefined,
        address: form.address.trim() || undefined,
        city: form.city.trim() || undefined,
        isActive: form.isActive,
      };
      if (!isEdit) payload.password = form.password;
      else if (form.password) payload.password = form.password;
      if (isEdit) {
        await saAPI.updateAdmin(admin._id, payload);
        toast.add("Changes saved", `${form.shopName} has been updated successfully.`);
      } else {
        await saAPI.createAdmin(payload);
        toast.add("Admin created", `${form.shopName} has been added to the network.`);
      }
      onSaved();
      onClose();
    } catch (err) {
      toast.add("Save failed", err.response?.data?.message || "Something went wrong. Please try again.", "error");
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  const e = errors;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white w-full sm:max-w-lg flex flex-col shadow-2xl overflow-hidden animate-slideUp"
        style={{ maxHeight: "92dvh", borderRadius: "16px 16px 0 0" }}>

        {/* Color top bar */}
        <div className={`h-1 w-full shrink-0 ${isEdit ? "bg-gradient-to-r from-amber-400 to-orange-400" : "bg-gradient-to-r from-emerald-400 to-teal-400"}`} />

        {/* Mobile handle */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-0.5 shrink-0">
          <div className="w-8 h-1 rounded-full bg-gray-200" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-gray-100 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0
              ${isEdit ? "bg-amber-50 text-amber-600" : "bg-emerald-50 text-emerald-700"}`}>
              <Icon path={isEdit ? I.edit : I.plus} size={15} />
            </div>
            <div>
              <h2 className="text-sm font-black text-gray-900 leading-tight">
                {isEdit ? "Edit Shop Admin" : "Create Shop Admin"}
              </h2>
              <p className="text-[11px] text-gray-400 mt-0.5 font-medium">
                {isEdit ? `Editing ${admin?.shopName}` : "Add a new shop to the network"}
              </p>
            </div>
          </div>
          <button onClick={onClose}
            className="w-7 h-7 rounded-lg hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600 transition shrink-0">
            <Icon path={I.close} size={14} />
          </button>
        </div>

        {/* Scrollable form */}
        <div className="overflow-y-auto flex-1 overscroll-contain">
          <div className="px-5 py-5 space-y-5">

            {/* Account Details */}
            <div>
              <SectionDivider color="amber">Account Details</SectionDivider>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <TextInput label="Full Name" value={form.name} onChange={set("name")} onBlur={blur("name")}
                  placeholder="Ahmed Khan" required error={touched.name ? e.name : ""} className="pl-3" />
                <TextInput label="Email Address" icon={I.mail} type="email" value={form.email}
                  onChange={set("email")} onBlur={blur("email")}
                  placeholder="admin@shop.com" required error={touched.email ? e.email : ""} />
                {!isEdit && (
                  <PasswordInput label="Password"
                    value={form.password} onChange={set("password")}
                    placeholder="Minimum 8 characters"
                    required error={touched.password ? e.password : ""} />
                )}

                {/* Status */}
                <div className="flex flex-col gap-1.5">
                  <FieldLabel>Account Status</FieldLabel>
                  <div className="flex gap-2 h-[42px]">
                    {[
                      { val: true,  label: "Active",   activeClass: "border-emerald-400 bg-emerald-50 text-emerald-700 shadow-emerald-100" },
                      { val: false, label: "Inactive", activeClass: "border-red-400 bg-red-50 text-red-600 shadow-red-100" },
                    ].map(({ val, label, activeClass }) => (
                      <button key={String(val)} type="button" onClick={() => setForm(f => ({ ...f, isActive: val }))}
                        className={`flex-1 rounded-xl border-2 text-xs font-black transition-all duration-200
                          ${form.isActive === val
                            ? `${activeClass} shadow-sm`
                            : "border-gray-200 text-gray-400 hover:border-gray-300 bg-white"
                          }`}>
                        <span className="flex items-center justify-center gap-1.5">
                          <span className={`w-1.5 h-1.5 rounded-full ${form.isActive === val ? (val ? "bg-emerald-500" : "bg-red-400") : "bg-gray-300"}`} />
                          {label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Shop Details */}
            <div>
              <SectionDivider color="blue">Shop Details</SectionDivider>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <TextInput label="Shop Name" icon={I.shop} value={form.shopName}
                  onChange={set("shopName")} onBlur={blur("shopName")}
                  placeholder="Gold Palace Karachi" required error={touched.shopName ? e.shopName : ""} />
                <TextInput label="City" icon={I.city} value={form.city} onChange={set("city")}
                  placeholder="Karachi" />
                <PhoneField label="Phone Number" value={form.phoneNumber}
                  onChange={set("phoneNumber")} required error={touched.phoneNumber ? e.phoneNumber : ""} />
                <WhatsAppField label="WhatsApp Number" value={form.whatsappNumber}
                  onChange={set("whatsappNumber")} error={touched.whatsappNumber ? e.whatsappNumber : ""} />
                <div className="sm:col-span-2">
                  <TextInput label="Address" icon={I.mapPin} value={form.address} onChange={set("address")}
                    placeholder="Shop #12, Gold Market, Saddar, Karachi" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-gray-100 shrink-0 bg-white">
          <div className="flex gap-2 justify-end">
            <button type="button" onClick={onClose}
              className="px-4 py-2 border-2 border-gray-200 rounded-lg text-xs font-bold text-gray-600 hover:bg-gray-50 hover:border-gray-300 transition-all">
              Cancel
            </button>
            <button type="button" onClick={submit} disabled={saving}
              className={`px-5 py-2 rounded-lg text-xs font-black text-white transition-all disabled:opacity-60 shadow-sm flex items-center gap-1.5
                ${isEdit ? "bg-amber-500 hover:bg-amber-600 shadow-amber-200" : "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200"}`}>
              {saving ? (
                <>
                  <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Saving…
                </>
              ) : (isEdit ? "Save Changes" : "Create Admin")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── VIEW MODAL ───────────────────────────────────────────────────────────────
function ViewModal({ open, admin, onClose, onEdit, onToggle, onDelete, toggling, deleting, toast }) {
  const [prices, setPrices] = useState(null);
  const [loadingPrices, setLoadingPrices] = useState(false);

  useEffect(() => {
    if (!open || !admin) return;
    setLoadingPrices(true);
    saAPI.getDashboard()
      .then(res => setPrices(res.data?.livePrices || res.data))
      .catch(() => toast.add("Prices unavailable", "Could not load live prices.", "warning"))
      .finally(() => setLoadingPrices(false));
  }, [open, admin?._id]);

  if (!open || !admin) return null;

  const gold = prices?.gold;
  const silver = prices?.silver;
  const currencies = prices?.currencies?.adjusted ?? prices?.currencies ?? {};
  const base2385 = gold?.base2385PerTolaPKR ?? (gold?.basePricePerTolaPKR != null ? Math.round(gold.basePricePerTolaPKR * 23.85 / 24) : null);

  const sellPrices = [
    { label: "24K Gold",    live: gold?.basePricePerTolaPKR,   diff: admin.diff_24k    ?? 0, final: gold?.basePricePerTolaPKR   != null ? gold.basePricePerTolaPKR   + (admin.diff_24k    ?? 0) : null, color: "amber" },
    { label: "23.85K Gold", live: base2385,                    diff: admin.diff_2385k  ?? 0, final: base2385                    != null ? base2385                   + (admin.diff_2385k  ?? 0) : null, color: "orange" },
    { label: "Silver 999",  live: silver?.basePricePerTolaPKR, diff: admin.diff_silver ?? 0, final: silver?.basePricePerTolaPKR != null ? silver.basePricePerTolaPKR + (admin.diff_silver ?? 0) : null, color: "slate" },
  ];
  const buyPrices = [
    { label: "24K Gold",    live: gold?.basePricePerTolaPKR,   diff: admin.buy_diff_24k    ?? 0, final: gold?.basePricePerTolaPKR   != null ? gold.basePricePerTolaPKR   + (admin.buy_diff_24k    ?? 0) : null, color: "blue" },
    { label: "23.85K Gold", live: base2385,                    diff: admin.buy_diff_2385k  ?? 0, final: base2385                    != null ? base2385                   + (admin.buy_diff_2385k  ?? 0) : null, color: "sky" },
    { label: "Silver 999",  live: silver?.basePricePerTolaPKR, diff: admin.buy_diff_silver ?? 0, final: silver?.basePricePerTolaPKR != null ? silver.basePricePerTolaPKR + (admin.buy_diff_silver ?? 0) : null, color: "cyan" },
  ];

  const priceStyles = {
    amber:  { bg: "bg-amber-50",   border: "border-amber-200",  text: "text-amber-700" },
    orange: { bg: "bg-orange-50",  border: "border-orange-200", text: "text-orange-700" },
    slate:  { bg: "bg-slate-50",   border: "border-slate-200",  text: "text-slate-600" },
    blue:   { bg: "bg-blue-50",    border: "border-blue-200",   text: "text-blue-700" },
    sky:    { bg: "bg-sky-50",     border: "border-sky-200",    text: "text-sky-700" },
    cyan:   { bg: "bg-cyan-50",    border: "border-cyan-200",   text: "text-cyan-700" },
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-5">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white w-full sm:max-w-lg flex flex-col shadow-2xl overflow-hidden animate-slideUp"
        style={{ maxHeight: "85dvh", borderRadius: "16px 16px 0 0" }}>

        <div className={`h-1 w-full shrink-0 ${admin.isActive ? "bg-gradient-to-r from-emerald-400 to-teal-400" : "bg-gradient-to-r from-red-400 to-rose-400"}`} />

        <div className="sm:hidden flex justify-center pt-2.5 pb-0.5 shrink-0">
          <div className="w-8 h-1 rounded-full bg-gray-200" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-gray-100 shrink-0">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <Avatar admin={admin} size={40} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-black text-gray-900 truncate">{admin.shopName}</h2>
                <StatusBadge active={admin.isActive} />
              </div>
              <p className="text-[11px] text-gray-400 mt-0.5 font-semibold">{admin.name}</p>
            </div>
          </div>
          <button onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600 transition shrink-0 ml-2">
            <Icon path={I.close} size={14} />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 overscroll-contain">
          <div className="px-5 py-5 space-y-6">

            {/* Contact - Side by side */}
            <div>
              <SectionDivider color="gray">Contact Information</SectionDivider>
              <div className="grid grid-cols-2  gap-2">
                {[
                  { icon: I.mail,   label: "Email",    val: admin.email },
                  { icon: I.phone,  label: "Phone",    val: admin.phoneNumber },
                  { icon: I.phone,  label: "WhatsApp", val: admin.whatsappNumber ? "+92 " + admin.whatsappNumber : null },
                  { icon: I.city,   label: "City",     val: admin.city },
                  { icon: I.mapPin, label: "Address",  val: admin.address },
                ].filter(r => r.val).map((row) => (
                  <div key={row.label}
                    className="bg-gray-50 rounded-xl border border-gray-100 p-3 flex items-start gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-white border border-gray-200 flex items-center justify-center text-gray-400 shrink-0 mt-0.5">
                      <Icon path={row.icon} size={11} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[9px] text-gray-400 font-black uppercase tracking-widest">{row.label}</p>
                      <p className="text-xs font-semibold text-gray-800 mt-0.5 break-all">{row.val}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Prices */}
            {loadingPrices ? (
              <div className="flex flex-col items-center py-8 gap-3">
                <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
                <p className="text-[11px] text-gray-400 font-semibold">Loading live prices…</p>
              </div>
            ) : (
              <>
                {/* Sell prices */}
                <div>
                  <SectionDivider color="amber">Sell Prices — Customer Buys</SectionDivider>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {sellPrices.map(({ label, live, diff, final, color }) => {
                      const s = priceStyles[color];
                      return (
                        <div key={label} className={`${s.bg} border ${s.border} rounded-xl p-3 flex flex-col gap-2.5`}>
                          <div className="flex items-center justify-between">
                            <p className={`text-[9px] font-black uppercase tracking-widest ${s.text}`}>{label}</p>
                            <span className="text-[8px] font-black px-1.5 py-0.5 rounded-lg bg-amber-100 text-amber-700">SELL</span>
                          </div>
                          <div>
                            <p className="text-lg font-black text-gray-900 leading-none font-mono">
                              {final != null ? `PKR ${fmt(final)}` : "—"}
                            </p>
                            <p className="text-[9px] text-gray-400 mt-0.5">per tola</p>
                          </div>
                          <div className="pt-2 border-t border-white/70 space-y-1">
                            <div className="flex justify-between text-[10px]">
                              <span className="text-gray-400">Live rate</span>
                              <span className="font-bold text-gray-600 font-mono">{live != null ? `PKR ${fmt(live)}` : "—"}</span>
                            </div>
                            <div className="flex justify-between text-[10px]">
                              <span className="text-gray-400">Markup</span>
                              <span className={`font-black font-mono ${diff > 0 ? "text-emerald-600" : diff < 0 ? "text-red-500" : "text-gray-400"}`}>
                                {diff > 0 ? "+" : ""}{fmt(diff)}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Buy prices */}
                <div>
                  <SectionDivider color="blue">Buy Prices — Customer Sells</SectionDivider>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {buyPrices.map(({ label, live, diff, final, color }) => {
                      const s = priceStyles[color];
                      return (
                        <div key={label} className={`${s.bg} border ${s.border} rounded-xl p-3 flex flex-col gap-2.5`}>
                          <div className="flex items-center justify-between">
                            <p className={`text-[9px] font-black uppercase tracking-widest ${s.text}`}>{label}</p>
                            <span className="text-[8px] font-black px-1.5 py-0.5 rounded-lg bg-blue-100 text-blue-700">BUY</span>
                          </div>
                          <div>
                            <p className="text-lg font-black text-gray-900 leading-none font-mono">
                              {final != null ? `PKR ${fmt(final)}` : "—"}
                            </p>
                            <p className="text-[9px] text-gray-400 mt-0.5">per tola</p>
                          </div>
                          <div className="pt-2 border-t border-white/70 space-y-1">
                            <div className="flex justify-between text-[10px]">
                              <span className="text-gray-400">Live rate</span>
                              <span className="font-bold text-gray-600 font-mono">{live != null ? `PKR ${fmt(live)}` : "—"}</span>
                            </div>
                            <div className="flex justify-between text-[10px]">
                              <span className="text-gray-400">Diff</span>
                              <span className={`font-black font-mono ${diff < 0 ? "text-red-500" : diff > 0 ? "text-emerald-600" : "text-gray-400"}`}>
                                {diff > 0 ? "+" : ""}{fmt(diff)}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Currency rates */}
                {Object.keys(currencies).length > 0 && (
                  <div>
                    <SectionDivider color="violet">Currency Exchange Rates</SectionDivider>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {[
                        { title: "Sell Rates", bg: "bg-amber-50/50", border: "border-amber-100", textH: "text-amber-700", dot: "bg-amber-400", getRateKey: (info) => info?.adjustedRate, getDiff: (info) => info?.difference ?? 0 },
                        { title: "Buy Rates",  bg: "bg-blue-50/50",  border: "border-blue-100",  textH: "text-blue-700",  dot: "bg-blue-400",  getRateKey: (info) => info?.buyRate,       getDiff: (info) => info?.buy_difference ?? 0 },
                      ].map(({ title, bg, border, textH, dot, getRateKey, getDiff }) => (
                        <div key={title} className={`${bg} border ${border} rounded-xl p-3.5`}>
                          <p className={`text-[9px] font-black uppercase tracking-widest ${textH} mb-2.5 flex items-center gap-1.5`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />{title}
                          </p>
                          <div className="space-y-2.5">
                            {Object.entries(currencies).map(([code, info]) => {
                              const meta = CURRENCY_META[code];
                              const rate = getRateKey(info);
                              const diff = getDiff(info);
                              return (
                                <div key={code} className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <span className="text-lg">{meta?.flag ?? "🌐"}</span>
                                    <div>
                                      <p className="text-[11px] font-black text-gray-800">{code}</p>
                                      <p className="text-[9px] text-gray-400">{meta?.name}</p>
                                    </div>
                                  </div>
                                  <div className="text-right">
                                    <p className="text-[11px] font-black text-gray-900 font-mono">{rate != null ? `PKR ${fmt(rate, 2)}` : "—"}</p>
                                    {diff !== 0 && (
                                      <p className={`text-[9px] font-bold font-mono ${diff > 0 ? "text-emerald-600" : "text-red-500"}`}>
                                        ({diff > 0 ? "+" : ""}{fmt(diff, 2)})
                                      </p>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Performance */}
                {(admin.totalSales != null || admin.totalPurchases != null) && (
                  <div>
                    <SectionDivider color="emerald">Performance Overview</SectionDivider>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {[
                        { label: "Total Sales",     value: `PKR ${fmt(admin.totalSales)}`,    tc: "text-blue-700",    bg: "bg-blue-50",    bd: "border-blue-100" },
                        { label: "Total Purchases", value: `PKR ${fmt(admin.totalPurchases)}`, tc: "text-purple-700",  bg: "bg-purple-50",  bd: "border-purple-100" },
                        { label: "Sales Orders",    value: fmt(admin.salesCount),              tc: "text-emerald-700", bg: "bg-emerald-50", bd: "border-emerald-100" },
                        { label: "Purchase Orders", value: fmt(admin.purchasesCount),          tc: "text-orange-700",  bg: "bg-orange-50",  bd: "border-orange-100" },
                      ].map(({ label, value, tc, bg, bd }) => (
                        <div key={label} className={`${bg} border ${bd} rounded-xl p-3 text-center`}>
                          <p className={`text-sm font-black ${tc} leading-tight`}>{value}</p>
                          <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mt-1 leading-tight">{label}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Footer actions */}
        <div className="px-5 py-4 border-t border-gray-100 shrink-0 bg-white">
          <div className="flex gap-2">
            <button onClick={() => onToggle(admin)} disabled={toggling}
              className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all disabled:opacity-60 border-2 flex items-center justify-center gap-1.5
                ${admin.isActive ? "bg-red-50 text-red-600 border-red-200 hover:bg-red-100" : "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"}`}>
              {toggling ? <span className="w-3 h-3 border-2 border-current/30 border-t-current rounded-full animate-spin" /> : null}
              {admin.isActive ? "Deactivate" : "Activate"}
            </button>
            <button onClick={() => { onClose(); onEdit(admin); }}
              className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-amber-50 text-amber-700 border-2 border-amber-200 hover:bg-amber-100 transition-all flex items-center justify-center gap-1.5">
              <Icon path={I.edit} size={12} /> Edit
            </button>
            <button onClick={() => onDelete(admin)} disabled={deleting}
              className="flex-1 py-2.5 rounded-xl text-xs font-black bg-gray-900 text-white hover:bg-gray-700 transition-all disabled:opacity-60 border-2 border-gray-900 flex items-center justify-center gap-1.5">
              {deleting ? <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Icon path={I.trash} size={12} />}
              Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── ADMIN CARD ───────────────────────────────────────────────────────────────
function AdminCard({ admin, onView, onEdit, onToggle, onDelete, toggling, deleting }) {
  const sellDiffs = [
    { label: "24K",  val: admin.diff_24k    ?? 0 },
    { label: "23.85K", val: admin.diff_2385k  ?? 0 },
    { label: "Ag",   val: admin.diff_silver ?? 0 },
  ];
  const buyDiffs = [
    { label: "24K",  val: admin.buy_diff_24k    ?? 0 },
    { label: "23.85K", val: admin.buy_diff_2385k  ?? 0 },
    { label: "Ag",   val: admin.buy_diff_silver ?? 0 },
  ];

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5 overflow-hidden flex flex-col group">
      <div className={`h-1 w-full ${admin.isActive ? "bg-gradient-to-r from-emerald-400 to-teal-400" : "bg-gradient-to-r from-red-300 to-rose-300"}`} />

      <div className="p-4 flex flex-col gap-4 flex-1">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar admin={admin} size={44} />
            <div className="min-w-0">
              <p className="font-black text-gray-900 text-sm leading-tight truncate">{admin.shopName}</p>
              <p className="text-[11px] text-gray-500 font-medium truncate mt-0.5">{admin.name}</p>
            </div>
          </div>
          <StatusBadge active={admin.isActive} small />
        </div>

        {/* Contact */}
        <div className="space-y-1.5">
          {[
            { icon: I.mail,  val: admin.email },
            { icon: I.city,  val: admin.city },
            { icon: I.phone, val: admin.phoneNumber },
          ].filter(r => r.val).map((r, i) => (
            <div key={i} className="flex items-center gap-2 text-xs text-gray-500">
              <Icon path={r.icon} size={12} className="shrink-0 text-gray-300" />
              <span className="truncate font-medium">{r.val}</span>
            </div>
          ))}
        </div>

        {/* Diff badges */}
        <div className="space-y-1.5">
          <div className="grid grid-cols-3 gap-1.5">
            {sellDiffs.map(({ label, val }) => (
              <div key={`s${label}`}
                className={`rounded-lg px-2 py-2 text-center border
                  ${val > 0 ? "bg-emerald-50 border-emerald-100" : val < 0 ? "bg-red-50 border-red-100" : "bg-gray-50 border-gray-100"}`}>
                <p className="text-[9px] text-gray-400 leading-tight font-bold">{label} S</p>
                <p className={`text-[10px] font-black mt-0.5 font-mono ${val > 0 ? "text-emerald-700" : val < 0 ? "text-red-600" : "text-gray-400"}`}>
                  {val > 0 ? "+" : ""}{fmt(val)}
                </p>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {buyDiffs.map(({ label, val }) => (
              <div key={`b${label}`}
                className={`rounded-lg px-2 py-2 text-center border
                  ${val < 0 ? "bg-red-50 border-red-100" : val > 0 ? "bg-blue-50 border-blue-100" : "bg-gray-50 border-gray-100"}`}>
                <p className="text-[9px] text-gray-400 leading-tight font-bold">{label} B</p>
                <p className={`text-[10px] font-black mt-0.5 font-mono ${val < 0 ? "text-red-600" : val > 0 ? "text-blue-700" : "text-gray-400"}`}>
                  {val > 0 ? "+" : ""}{fmt(val)}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-1.5 mt-auto pt-1">
          <button onClick={() => onView(admin)}
            className="flex-1 py-2 rounded-xl bg-gray-50 hover:bg-gray-100 text-gray-600 text-[11px] font-bold transition-all flex items-center justify-center gap-1 border border-gray-100">
            <Icon path={I.eye} size={12} /> View
          </button>
          <button onClick={() => onEdit(admin)}
            className="flex-1 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-700 text-[11px] font-bold transition-all flex items-center justify-center gap-1 border border-amber-100">
            <Icon path={I.edit} size={12} /> Edit
          </button>
          <button onClick={() => onToggle(admin)} disabled={toggling === (admin._id ?? admin.id)}
            className={`flex-1 py-2 rounded-xl text-[11px] font-bold transition-all flex items-center justify-center border disabled:opacity-50
              ${admin.isActive ? "bg-red-50 hover:bg-red-100 text-red-600 border-red-100" : "bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-100"}`}>
            {toggling === (admin._id ?? admin.id) ? "…" : admin.isActive ? "Deactivate" : "Activate"}
          </button>
          <button onClick={() => onDelete(admin)} disabled={deleting === (admin._id ?? admin.id)}
            className="w-8 h-8 rounded-xl bg-gray-900 hover:bg-gray-700 text-white flex items-center justify-center transition-all disabled:opacity-50 shrink-0">
            <Icon path={I.trash} size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── PAGINATION ───────────────────────────────────────────────────────────────
function Pagination({ currentPage, totalPages, pageSize, setPageSize, setCurrentPage, totalItems }) {
  const pageSizes = [20, 30, 50];
  const from = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const to   = Math.min(currentPage * pageSize, totalItems);

  const pages = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    pages.push(1);
    if (currentPage > 3) pages.push("...");
    for (let i = Math.max(2, currentPage - 1); i <= Math.min(totalPages - 1, currentPage + 1); i++) pages.push(i);
    if (currentPage < totalPages - 2) pages.push("...");
    pages.push(totalPages);
  }

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-1 pt-2">
      {/* Info + page size */}
      <div className="flex items-center gap-4 flex-wrap justify-center sm:justify-start">
        <p className="text-xs text-gray-400 font-semibold">
          Showing <span className="font-black text-gray-700">{from}–{to}</span> of <span className="font-black text-gray-700">{totalItems}</span> admins
        </p>
        <div className="flex items-center gap-1.5">
          <p className="text-xs text-gray-400 font-semibold">Per page:</p>
          <div className="flex gap-1">
            {pageSizes.map(s => (
              <button key={s} onClick={() => { setPageSize(s); setCurrentPage(1); }}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all
                  ${pageSize === s ? "bg-amber-500 text-white shadow-sm" : "bg-gray-100 text-gray-500 hover:bg-gray-200"}`}>
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Page buttons */}
      {totalPages > 1 && (
        <div className="flex items-center gap-1">
          <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}
            className="w-8 h-8 rounded-xl border-2 border-gray-200 flex items-center justify-center text-gray-500 hover:border-amber-400 hover:text-amber-600 disabled:opacity-30 disabled:cursor-not-allowed transition-all">
            <Icon path={I.chevL} size={14} />
          </button>
          {pages.map((p, i) => (
            p === "..." ? (
              <span key={`e${i}`} className="w-8 h-8 flex items-center justify-center text-gray-400 text-xs">…</span>
            ) : (
              <button key={p} onClick={() => setCurrentPage(p)}
                className={`w-8 h-8 rounded-xl text-xs font-black transition-all
                  ${currentPage === p
                    ? "bg-amber-500 text-white shadow-sm shadow-amber-200"
                    : "border-2 border-gray-200 text-gray-600 hover:border-amber-400 hover:text-amber-600"}`}>
                {p}
              </button>
            )
          ))}
          <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}
            className="w-8 h-8 rounded-xl border-2 border-gray-200 flex items-center justify-center text-gray-500 hover:border-amber-400 hover:text-amber-600 disabled:opacity-30 disabled:cursor-not-allowed transition-all">
            <Icon path={I.chevR} size={14} />
          </button>
        </div>
      )}
    </div>
  );
}

// ─── MAIN PAGE ────────────────────────────────────────────────────────────────
export default function AdminManagement() {
  const [admins, setAdmins]         = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError]   = useState("");

  const [search, setSearch]   = useState("");
  const [filter, setFilter]   = useState("all");
  const [sortBy, setSortBy]   = useState("none"); // none | price_high | price_low
  const [showSortMenu, setShowSortMenu] = useState(false);
  const sortRef = useRef(null);

  const [pageSize, setPageSize]       = useState(20);
  const [currentPage, setCurrentPage] = useState(1);

  const [modalOpen, setModalOpen]   = useState(false);
  const [editAdmin, setEditAdmin]   = useState(null);
  const [viewAdmin, setViewAdmin]   = useState(null);
  const [viewOpen, setViewOpen]     = useState(false);
  const [confirm, setConfirm]       = useState({ open: false, type: "", admin: null });
  const [toggling, setToggling]     = useState(null);
  const [deleting, setDeleting]     = useState(null);

  const toast = useToast();

  // Close sort menu on outside click
  useEffect(() => {
    const handler = (e) => { if (sortRef.current && !sortRef.current.contains(e.target)) setShowSortMenu(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const fetchAdmins = useCallback(async (isRefresh = false) => {
    setLoadError("");
    isRefresh ? setRefreshing(true) : setLoading(true);
    try {
      const res = await saAPI.getAdmins();
      setAdmins(res.data?.admins ?? res.data ?? []);
    } catch (err) {
      setLoadError(err.response?.data?.message || "Failed to load admins.");
      toast.add("Load failed", err.response?.data?.message || "Could not load admin list.", "error");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchAdmins(); }, [fetchAdmins]);

  // Filter → sort → paginate
  const filtered = admins.filter(a => {
    const matchFilter = filter === "all" || (filter === "active" && a.isActive) || (filter === "inactive" && !a.isActive);
    const q = search.toLowerCase().trim();
    const matchSearch = !q || [a.shopName, a.name, a.email, a.city].some(v => v?.toLowerCase().includes(q));
    return matchFilter && matchSearch;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === "none") return 0;
    const aVal = a.diff_24k ?? 0;
    const bVal = b.diff_24k ?? 0;
    return sortBy === "price_high" ? bVal - aVal : aVal - bVal;
  });

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage   = Math.min(currentPage, totalPages);
  const paginated  = sorted.slice((safePage - 1) * pageSize, safePage * pageSize);

  // Reset to page 1 on filter/sort/search change
  useEffect(() => { setCurrentPage(1); }, [search, filter, sortBy, pageSize]);

  const handleToggle = async (admin) => {
    setToggling(admin._id ?? admin.id);
    try {
      await saAPI.toggleAdminStatus(admin._id ?? admin.id);
      toast.add("Status updated", `${admin.shopName} ${admin.isActive ? "deactivated" : "activated"} successfully.`);
      await fetchAdmins(true);
      if (viewAdmin?._id === admin._id) setViewAdmin(d => d ? { ...d, isActive: !d.isActive } : d);
    } catch (err) {
      toast.add("Toggle failed", err.response?.data?.message || "Could not update status.", "error");
    } finally {
      setToggling(null);
      setConfirm({ open: false, type: "", admin: null });
    }
  };

  const handleDelete = async () => {
    const admin = confirm.admin;
    if (!admin) return;
    setDeleting(admin._id ?? admin.id);
    try {
      await saAPI.deleteAdmin(admin._id ?? admin.id);
      toast.add("Admin deleted", `${admin.shopName} has been permanently removed.`);
      if (viewOpen && viewAdmin?._id === admin._id) setViewOpen(false);
      await fetchAdmins(true);
    } catch (err) {
      toast.add("Delete failed", err.response?.data?.message || "Could not delete admin.", "error");
    } finally {
      setDeleting(null);
      setConfirm({ open: false, type: "", admin: null });
    }
  };

  const total    = admins.length;
  const active   = admins.filter(a => a.isActive).length;
  const inactive = total - active;

  const sortLabels = { none: "Default Order", price_high: "Price: High → Low", price_low: "Price: Low → High" };
  const sortIcons  = { none: I.sort, price_high: I.sortZA, price_low: I.sortAZ };

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="flex flex-col items-center gap-4">
        <div className="relative w-14 h-14">
          <div className="absolute inset-0 rounded-full border-2 border-amber-100" />
          <div className="absolute inset-0 rounded-full border-2 border-t-amber-500 animate-spin" />
        </div>
        <p className="text-sm text-gray-400 font-semibold">Loading shop admins…</p>
      </div>
    </div>
  );

  if (loadError) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6 text-center px-4">
      <div className="w-16 h-16 rounded-3xl bg-red-50 border border-red-100 flex items-center justify-center text-red-400">
        <Icon path={I.alert} size={30} />
      </div>
      <div>
        <p className="font-black text-gray-900 text-2xl">Failed to load admins</p>
        <p className="text-sm text-gray-500 mt-2 max-w-sm leading-relaxed">{loadError}</p>
      </div>
      <button onClick={() => fetchAdmins()}
        className="px-7 py-3.5 bg-amber-500 hover:bg-amber-600 text-white text-sm font-black rounded-2xl transition-all shadow-sm shadow-amber-200 flex items-center gap-2">
        <Icon path={I.refresh} size={15} /> Try Again
      </button>
    </div>
  );

  return (
    <>
      {/* Inline styles for animation */}
      <style>{`
        @keyframes slideUp { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }
        .animate-slideUp { animation: slideUp 0.22s cubic-bezier(.16,1,.3,1) forwards; }
      `}</style>

      <div className="space-y-6 pb-20 max-w-screen-2xl mx-auto px-0">

        {/* ── Header ── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight">Admin Management</h1>
            <p className="text-sm text-gray-500 mt-1">Manage all shop admins across the network</p>
          </div>
          <div className="flex items-center gap-2.5">
            <button onClick={() => fetchAdmins(true)} disabled={refreshing}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 border-gray-200 bg-white hover:bg-gray-50 text-sm font-bold text-gray-600 shadow-sm transition-all disabled:opacity-50">
              <Icon path={I.refresh} size={15} className={refreshing ? "animate-spin" : ""} />
              <span className="hidden sm:inline">{refreshing ? "Refreshing…" : "Refresh"}</span>
            </button>
            <button onClick={() => { setEditAdmin(null); setModalOpen(true); }}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-black shadow-sm shadow-amber-200 transition-all">
              <Icon path={I.plus} size={15} />
              <span>New Admin</span>
            </button>
          </div>
        </div>

        {/* ── Stats ── */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "Total Shops", value: total,    color: "text-gray-900",    bg: "bg-white border-gray-200",          dot: "bg-gray-400" },
            { label: "Active",      value: active,   color: "text-emerald-700", bg: "bg-emerald-50 border-emerald-200",  dot: "bg-emerald-400" },
            { label: "Inactive",    value: inactive, color: "text-red-600",     bg: "bg-red-50 border-red-200",          dot: "bg-red-400" },
          ].map(({ label, value, color, bg, dot }) => (
            <div key={label} className={`rounded-2xl border-2 ${bg} px-3 sm:px-5 py-4 sm:py-5 text-center shadow-sm`}>
              <div className="flex items-center justify-center gap-1.5 mb-1">
                <span className={`w-2 h-2 rounded-full ${dot}`} />
              </div>
              <p className={`text-2xl sm:text-4xl font-black ${color} leading-none`}>{value}</p>
              <p className="text-[9px] sm:text-[11px] font-bold text-gray-400 uppercase tracking-widest mt-1.5">{label}</p>
            </div>
          ))}
        </div>

        {/* ── Search, Filter, Sort ── */}
        <div className="space-y-3">
          {/* Search + sort */}
          <div className="flex gap-2.5">
            <div className="relative flex-1">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                <Icon path={I.search} size={15} />
              </span>
              <input type="text" value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search shop, admin, email or city…"
                className="w-full pl-11 pr-4 py-3 rounded-xl border-2 border-gray-200 bg-white text-sm font-medium text-gray-900 focus:outline-none focus:border-amber-400 focus:shadow-[0_0_0_3px_rgba(251,191,36,0.12)] transition-all placeholder:text-gray-300" />
            </div>

            {/* Sort dropdown */}
            <div ref={sortRef} className="relative">
              <button onClick={() => setShowSortMenu(s => !s)}
                className={`flex items-center gap-2 px-4 py-3 rounded-xl border-2 text-sm font-bold transition-all whitespace-nowrap
                  ${sortBy !== "none" ? "border-amber-400 bg-amber-50 text-amber-700 shadow-[0_0_0_3px_rgba(251,191,36,0.12)]" : "border-gray-200 bg-white text-gray-600 hover:border-gray-300"}`}>
                <Icon path={sortIcons[sortBy]} size={15} />
                <span className="hidden sm:inline">{sortBy === "none" ? "Sort" : sortLabels[sortBy]}</span>
              </button>
              {showSortMenu && (
                <div className="absolute right-0 top-full mt-2 w-52 bg-white rounded-2xl border-2 border-gray-100 shadow-xl z-20 overflow-hidden animate-slideUp">
                  {Object.entries(sortLabels).map(([key, label]) => (
                    <button key={key} onClick={() => { setSortBy(key); setShowSortMenu(false); }}
                      className={`w-full flex items-center gap-3 px-4 py-3.5 text-sm font-bold text-left transition-colors
                        ${sortBy === key ? "bg-amber-50 text-amber-700" : "text-gray-700 hover:bg-gray-50"}`}>
                      <Icon path={sortIcons[key]} size={15} className={sortBy === key ? "text-amber-600" : "text-gray-400"} />
                      {label}
                      {sortBy === key && <span className="ml-auto"><Icon path={I.check} size={13} className="text-amber-600" /></span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Status filters */}
          <div className="flex gap-2">
            {[
              { key: "all",      label: "All Shops",   count: total },
              { key: "active",   label: "Active",      count: active },
              { key: "inactive", label: "Inactive",    count: inactive },
            ].map(({ key, label, count }) => (
              <button key={key} onClick={() => setFilter(key)}
                className={`flex-1 sm:flex-none flex items-center justify-center gap-2 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-black transition-all border-2
                  ${filter === key
                    ? "bg-amber-500 text-white border-amber-500 shadow-sm shadow-amber-200"
                    : "bg-white border-gray-200 text-gray-500 hover:border-amber-300 hover:text-amber-600"}`}>
                {label}
                <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-lg
                  ${filter === key ? "bg-white/20 text-white" : "bg-gray-100 text-gray-500"}`}>
                  {count}
                </span>
              </button>
            ))}
          </div>

          {/* Active filter indicator */}
          {(search || filter !== "all" || sortBy !== "none") && (
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-[11px] text-gray-400 font-semibold">Active filters:</p>
              {search && (
                <span className="flex items-center gap-1.5 text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-1 rounded-lg">
                  "{search}"
                  <button onClick={() => setSearch("")} className="hover:text-blue-900"><Icon path={I.close} size={10} /></button>
                </span>
              )}
              {filter !== "all" && (
                <span className="flex items-center gap-1.5 text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-1 rounded-lg capitalize">
                  {filter}
                  <button onClick={() => setFilter("all")} className="hover:text-amber-900"><Icon path={I.close} size={10} /></button>
                </span>
              )}
              {sortBy !== "none" && (
                <span className="flex items-center gap-1.5 text-[11px] font-bold bg-violet-50 text-violet-700 border border-violet-200 px-2.5 py-1 rounded-lg">
                  {sortLabels[sortBy]}
                  <button onClick={() => setSortBy("none")} className="hover:text-violet-900"><Icon path={I.close} size={10} /></button>
                </span>
              )}
              <button onClick={() => { setSearch(""); setFilter("all"); setSortBy("none"); }}
                className="text-[11px] font-bold text-gray-400 hover:text-gray-600 underline ml-1 transition-colors">
                Clear all
              </button>
            </div>
          )}
        </div>

        {/* ── Grid ── */}
        {paginated.length === 0 ? (
          <div className="text-center py-20 px-4">
            <div className="w-20 h-20 rounded-3xl bg-gray-50 border-2 border-gray-100 flex items-center justify-center mx-auto mb-5 text-gray-200">
              <Icon path={I.shop} size={40} />
            </div>
            <p className="font-black text-gray-700 text-xl">
              {search || filter !== "all" ? "No admins match your filters" : "No shop admins yet"}
            </p>
            <p className="text-sm text-gray-400 mt-2 max-w-sm mx-auto">
              {search || filter !== "all"
                ? "Try adjusting your search or filter criteria"
                : "Click 'New Admin' to add your first shop to the network"}
            </p>
            {(search || filter !== "all") && (
              <button onClick={() => { setSearch(""); setFilter("all"); setSortBy("none"); }}
                className="mt-5 px-5 py-2.5 bg-amber-500 text-white text-sm font-black rounded-xl hover:bg-amber-600 transition-all shadow-sm shadow-amber-200">
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
            {paginated.map(admin => (
              <AdminCard key={admin._id ?? admin.id} admin={admin}
                onView={a => { setViewAdmin(a); setViewOpen(true); }}
                onEdit={a => { setEditAdmin(a); setModalOpen(true); }}
                onToggle={a => setConfirm({ open: true, type: "toggle", admin: a })}
                onDelete={a => setConfirm({ open: true, type: "delete", admin: a })}
                toggling={toggling} deleting={deleting} />
            ))}
          </div>
        )}

        {/* ── Pagination ── */}
        {sorted.length > 0 && (
          <div className="bg-white rounded-2xl border-2 border-gray-100 p-4 shadow-sm">
            <Pagination
              currentPage={safePage} totalPages={totalPages} pageSize={pageSize}
              setPageSize={setPageSize} setCurrentPage={setCurrentPage} totalItems={sorted.length} />
          </div>
        )}
      </div>

      {/* ── Modals ── */}
      <AdminFormModal open={modalOpen} admin={editAdmin}
        onClose={() => { setModalOpen(false); setEditAdmin(null); }}
        onSaved={() => fetchAdmins(true)} toast={toast} />

      <ViewModal open={viewOpen} admin={viewAdmin}
        onClose={() => setViewOpen(false)}
        onEdit={a => { setViewOpen(false); setEditAdmin(a); setModalOpen(true); }}
        onToggle={a => setConfirm({ open: true, type: "toggle", admin: a })}
        onDelete={a => { setViewOpen(false); setConfirm({ open: true, type: "delete", admin: a }); }}
        toggling={toggling === viewAdmin?._id} deleting={deleting === viewAdmin?._id}
        toast={toast} />

      <ConfirmDialog open={confirm.open}
        title={confirm.type === "delete" ? "Delete Shop Admin?" : confirm.admin?.isActive ? "Deactivate Admin?" : "Activate Admin?"}
        message={confirm.type === "delete"
          ? `This will permanently delete "${confirm.admin?.shopName}" and all associated data. This action cannot be undone.`
          : confirm.admin?.isActive
            ? `"${confirm.admin?.shopName}" will lose access immediately. You can reactivate anytime.`
            : `"${confirm.admin?.shopName}" will regain full system access.`}
        confirmLabel={confirm.type === "delete" ? "Delete Permanently" : confirm.admin?.isActive ? "Deactivate" : "Activate"}
        variant={confirm.type === "delete" || confirm.admin?.isActive ? "danger" : "success"}
        onConfirm={confirm.type === "delete" ? handleDelete : () => handleToggle(confirm.admin)}
        onCancel={() => setConfirm({ open: false, type: "", admin: null })}
        loading={confirm.type === "delete" ? !!deleting : !!toggling} />

      <Toast toasts={toast.toasts} removeToast={toast.remove} />
    </>
  );
}