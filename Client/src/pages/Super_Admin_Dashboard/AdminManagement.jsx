// pages/Super_Admin_Dashboard/AdminManagement.jsx
import { useState, useEffect, useCallback } from "react";
import * as saAPI from "../../services/superAdminApi";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmt = (n, digits = 0) =>
  n != null && !isNaN(Number(n))
    ? Number(n).toLocaleString("en-PK", { minimumFractionDigits: digits, maximumFractionDigits: digits })
    : "—";

const initials = (name) =>
  name ? name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2) : "?";

const AVATAR_COLORS = [
  "from-amber-400 to-yellow-500",
  "from-blue-400 to-indigo-500",
  "from-emerald-400 to-teal-500",
  "from-rose-400 to-pink-500",
  "from-violet-400 to-purple-500",
  "from-orange-400 to-amber-500",
];

const avatarColor = (name) => AVATAR_COLORS[(name?.charCodeAt(0) ?? 0) % AVATAR_COLORS.length];

const CURRENCY_META = {
  USD: { flag: "🇺🇸", symbol: "$",   name: "US Dollar"     },
  SAR: { flag: "🇸🇦", symbol: "﷼",   name: "Saudi Riyal"   },
  AED: { flag: "🇦🇪", symbol: "د.إ", name: "UAE Dirham"    },
  EUR: { flag: "🇪🇺", symbol: "€",   name: "Euro"          },
  GBP: { flag: "🇬🇧", symbol: "£",   name: "British Pound" },
};

// ─── Phone/WhatsApp helpers ───────────────────────────────────────────────────

const sanitizePhone = (raw) => {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("92")) {
    if (digits.length > 12) digits = digits.slice(0, 12);
  } else {
    if (digits.length > 11) digits = digits.slice(0, 11);
  }
  return digits;
};

const sanitizeWhatsApp = (raw) => {
  let digits = raw.replace(/\D/g, "");
  if (digits.length > 10) digits = digits.slice(0, 10);
  return digits;
};

const formatPhoneDisplay = (digits) => {
  if (!digits) return "";
  if (digits.startsWith("92")) {
    return "+92 " + digits.slice(2).replace(/(\d{3})(\d{3})(\d{4})/, "$1 $2 $3");
  } else {
    return digits.replace(/(\d{4})(\d{3})(\d{4})/, "$1 $2 $3");
  }
};

const formatWhatsAppDisplay = (digits) => {
  if (!digits) return "";
  const clean = digits.replace(/\D/g, "");
  if (clean.length >= 7) {
    return clean.replace(/(\d{3})(\d{3})(\d{4})/, "$1 $2 $3");
  }
  return clean;
};

const validatePhoneNumber = (value) => {
  if (!value || value === "") return "Phone number is required";
  const digits = value.replace(/\D/g, "");
  if (digits.length === 0) return "Phone number is required";
  if (digits.startsWith("92")) {
    if (digits.length !== 12) return "Enter complete number (12 digits with 92 prefix)";
    if (!/^92[0-9]{10}$/.test(digits)) return "Invalid format: 92 followed by 10 digits";
  } else if (digits.startsWith("0")) {
    if (digits.length !== 11) return "Enter complete number (11 digits starting with 0)";
    if (!/^0[0-9]{10}$/.test(digits)) return "Invalid format: must start with 0 and have 10 more digits";
  } else {
    // If just 10 digits typed (without 0 or 92 prefix)
    if (digits.length === 10) return ""; // Accept 10 digits
    return "Enter complete number (11 digits starting with 0)";
  }
  return "";
};

const validateWhatsAppNumber = (value) => {
  if (!value || value === "") return "";
  const digits = value.replace(/\D/g, "");
  if (digits.length < 10) return "Enter complete 10-digit number";
  if (digits.length > 10) return "Maximum 10 digits";
  if (!/^[0-9]{10}$/.test(digits)) return "Only digits allowed";
  return "";
};

// ─── Icons ────────────────────────────────────────────────────────────────────

const Ico = ({ d, className = "w-4 h-4" }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
    <path strokeLinecap="round" strokeLinejoin="round" d={d} />
  </svg>
);

const ICONS = {
  plus:    "M12 4v16m8-8H4",
  edit:    "M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z",
  trash:   "M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16",
  search:  "M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0",
  refresh: "M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15",
  shop:    "M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z M9 22V12h6v10",
  close:   "M6 18L18 6M6 6l12 12",
  check:   "M5 13l4 4L19 7",
  eye:     "M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z",
  eyeOff:  "M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21",
  alert:   "M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z",
  phone:   "M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.948V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z",
  mail:    "M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z",
  city:    "M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4",
  lock:    "M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z",
};

// ─── Toast ────────────────────────────────────────────────────────────────────

function Toast({ msg, type, onClose }) {
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(onClose, 4000);
    return () => clearTimeout(t);
  }, [msg, onClose]);
  if (!msg) return null;
  return (
    <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl text-sm font-semibold max-w-sm
      ${type === "error" ? "bg-red-600 text-white" : "bg-emerald-600 text-white"}`}>
      <Ico d={type === "error" ? ICONS.alert : ICONS.check} className="w-4 h-4 shrink-0" />
      <span className="flex-1">{msg}</span>
      <button onClick={onClose} className="opacity-70 hover:opacity-100 text-lg leading-none ml-1">×</button>
    </div>
  );
}

// ─── Confirm dialog ───────────────────────────────────────────────────────────

function ConfirmDialog({ open, title, message, confirmLabel, confirmClass, onConfirm, onCancel, loading }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-sm p-6 space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-red-50 flex items-center justify-center mx-auto">
          <Ico d={ICONS.alert} className="w-6 h-6 text-red-500" />
        </div>
        <div className="text-center">
          <p className="font-bold text-gray-900 text-lg">{title}</p>
          <p className="text-sm text-gray-500 mt-1">{message}</p>
        </div>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50 transition">
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className={`flex-1 py-2.5 rounded-xl text-sm font-bold text-white transition disabled:opacity-60 ${confirmClass}`}
          >
            {loading ? "Please wait…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Form field ───────────────────────────────────────────────────────────────

function Field({ label, icon, error, required, hint, children }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-bold uppercase tracking-widest text-gray-500">
        {label}{required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      <div className={`relative flex items-center rounded-xl border-2 bg-white transition-colors
        ${error ? "border-red-400" : "border-gray-200 focus-within:border-amber-400"}`}>
        {icon && (
          <span className="absolute left-3 text-gray-400 pointer-events-none">
            <Ico d={icon} className="w-4 h-4" />
          </span>
        )}
        <div className={icon ? "w-full pl-9" : "w-full"}>{children}</div>
      </div>
      {error && <p className="text-xs text-red-500 flex items-center gap-1"><Ico d={ICONS.alert} className="w-3 h-3" />{error}</p>}
      {!error && hint && <p className="text-xs text-gray-400">{hint}</p>}
    </div>
  );
}

function TextInput({ icon, error, hint, ...props }) {
  return (
    <Field label={props.label} icon={icon} error={error} required={props.required} hint={hint}>
      <input
        {...props}
        label={undefined}
        className="w-full py-2.5 pr-3 bg-transparent text-sm font-semibold text-gray-900 focus:outline-none placeholder-gray-300 rounded-xl"
      />
    </Field>
  );
}

// ─── Password field ───────────────────────────────────────────────────────────

function PasswordInput({ label, value, onChange, error, placeholder, required }) {
  const [show, setShow] = useState(false);
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-bold uppercase tracking-widest text-gray-500">
        {label}{required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      <div className={`relative flex items-center rounded-xl border-2 bg-white transition-colors
        ${error ? "border-red-400" : "border-gray-200 focus-within:border-amber-400"}`}>
        <span className="absolute left-3 text-gray-400 pointer-events-none">
          <Ico d={ICONS.lock} className="w-4 h-4" />
        </span>
        <input
          type={show ? "text" : "password"}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className="w-full pl-9 pr-10 py-2.5 bg-transparent text-sm font-semibold text-gray-900 focus:outline-none placeholder-gray-300 rounded-xl"
        />
        <button type="button" onClick={() => setShow((s) => !s)}
          className="absolute right-3 text-gray-400 hover:text-gray-600 transition">
          <Ico d={show ? ICONS.eyeOff : ICONS.eye} className="w-4 h-4" />
        </button>
      </div>
      {error && <p className="text-xs text-red-500 flex items-center gap-1"><Ico d={ICONS.alert} className="w-3 h-3" />{error}</p>}
    </div>
  );
}

// ─── Phone Input (with +92 prefix) ────────────────────────────────────────────

// ─── Phone Input ──────────────────────────────────────────────────────────────

function PhoneInput({ label, value, onChange, error, placeholder, required }) {
  const [displayValue, setDisplayValue] = useState("");

  // Sync display value when value prop changes externally
  useEffect(() => {
    if (value && value !== displayValue.replace(/\D/g, "")) {
      setDisplayValue(formatPhoneDisplay(value));
    } else if (!value) {
      setDisplayValue("");
    }
  }, [value]);

  const handleChange = (e) => {
    const raw = e.target.value;
    // Allow typing: digits, spaces, + sign
    const cleaned = raw.replace(/[^\d\s+]/g, "");
    
    // Extract digits and check max length
    let digits = cleaned.replace(/\D/g, "");
    
    // Enforce max length: 11 for local (0 prefix), 12 for international (92 prefix)
    if (digits.startsWith("92")) {
      if (digits.length > 12) digits = digits.slice(0, 12);
    } else {
      if (digits.length > 11) digits = digits.slice(0, 11);
    }
    
    // Reconstruct display value with proper formatting if needed
    let newDisplay;
    if (cleaned.includes("+") || cleaned.startsWith("92")) {
      // User is typing in international format
      newDisplay = digits.startsWith("92") ? "+92 " + digits.slice(2) : digits;
    } else {
      newDisplay = digits;
    }
    
    setDisplayValue(newDisplay);
    onChange(digits);
  };

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-bold uppercase tracking-widest text-gray-500">
        {label}{required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      <div className={`relative flex items-center rounded-xl border-2 bg-white transition-colors
        ${error ? "border-red-400" : "border-gray-200 focus-within:border-amber-400"}`}>
        <span className="absolute left-3 text-gray-400 pointer-events-none">
          <Ico d={ICONS.phone} className="w-4 h-4" />
        </span>
        <input
          type="text"
          inputMode="tel"
          value={displayValue}
          onChange={handleChange}
          onBlur={() => {
            // Format on blur for nice display
            const digits = displayValue.replace(/\D/g, "");
            if (digits) {
              setDisplayValue(formatPhoneDisplay(digits));
            }
          }}
          onFocus={() => {
            // Show raw digits on focus for easier editing
            const digits = displayValue.replace(/\D/g, "");
            setDisplayValue(digits);
          }}
          placeholder={placeholder || "03XX XXXXXXX"}
          maxLength={15} // +92 + space + 10 digits = 15 chars max
          className="w-full pl-9 pr-3 py-2.5 bg-transparent text-sm font-semibold text-gray-900 focus:outline-none placeholder-gray-300 rounded-xl"
        />
      </div>
      {error && <p className="text-xs text-red-500 flex items-center gap-1"><Ico d={ICONS.alert} className="w-3 h-3" />{error}</p>}
      {!error && <p className="text-xs text-gray-400">Format: 03XX XXXXXXX (11 digits) or +92 3XX XXXXXXX (12 digits)</p>}
    </div>
  );
}

// ─── WhatsApp Input (10 digits only) ──────────────────────────────────────────

function WhatsAppInput({ label, value, onChange, error, placeholder, required }) {
  const [displayValue, setDisplayValue] = useState("");

  // Sync display value when value prop changes externally
  useEffect(() => {
    if (value && value !== displayValue) {
      setDisplayValue(formatWhatsAppDisplay(value));
    } else if (!value) {
      setDisplayValue("");
    }
  }, [value]);

  const handleChange = (e) => {
    const raw = e.target.value;
    // Remove the +92 prefix if user tries to type it, then clean
    let cleaned = raw.replace(/^\+92\s?/, "").replace(/\D/g, "");
    // Max 10 digits
    if (cleaned.length > 10) cleaned = cleaned.slice(0, 10);
    
    setDisplayValue(cleaned);
    onChange(cleaned);
  };

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-bold uppercase tracking-widest text-gray-500">
        {label}{required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      <div className={`relative flex items-center rounded-xl border-2 bg-white transition-colors
        ${error ? "border-red-400" : "border-gray-200 focus-within:border-amber-400"}`}>
        <span className="absolute left-3 text-gray-400 pointer-events-none">
          <Ico d={ICONS.phone} className="w-4 h-4" />
        </span>
        {/* Always visible +92 prefix */}
        <span className="pl-9 text-sm font-bold text-gray-600 select-none pointer-events-none whitespace-nowrap">+92</span>
        <input
          type="text"
          inputMode="numeric"
          value={displayValue}
          onChange={handleChange}
          onBlur={() => {
            if (displayValue) {
              setDisplayValue(formatWhatsAppDisplay(displayValue));
            }
          }}
          onFocus={() => {
            // Show raw digits on focus for easier editing
            const digits = displayValue.replace(/\D/g, "");
            setDisplayValue(digits);
          }}
          placeholder={placeholder || "3XX XXXXXXX"}
          maxLength={13}
          className="w-full pl-1 pr-3 py-2.5 bg-transparent text-sm font-semibold text-gray-900 focus:outline-none placeholder-gray-300 rounded-xl"
        />
      </div>
      {error && <p className="text-xs text-red-500 flex items-center gap-1"><Ico d={ICONS.alert} className="w-3 h-3" />{error}</p>}
      {!error && <p className="text-xs text-gray-400">+92 prefix auto-added · Enter 10 digits</p>}
    </div>
  );
}

// ─── Admin form modal (Create/Edit) ───────────────────────────────────────────

const EMPTY_FORM = {
  name: "", email: "", password: "", shopName: "",
  phoneNumber: "", whatsappNumber: "", address: "", city: "",
  diff_24k: "0", diff_2385k: "0", diff_silver: "0",
  buy_diff_24k: "0", buy_diff_2385k: "0", buy_diff_silver: "0",
  isActive: true,
};

function AdminModal({ open, admin, onClose, onSaved, showToast }) {
  const isEdit = !!admin;
  const [form, setForm]     = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (isEdit && admin) {
      setForm({
        name:           admin.name          ?? "",
        email:          admin.email         ?? "",
        password:       "",
        shopName:       admin.shopName      ?? "",
        phoneNumber:    admin.phoneNumber   ?? "",
        whatsappNumber: admin.whatsappNumber ?? "",
        address:        admin.address       ?? "",
        city:           admin.city          ?? "",
        diff_24k:       (admin.diff_24k       ?? 0).toString(),
        diff_2385k:     (admin.diff_2385k     ?? 0).toString(),
        diff_silver:    (admin.diff_silver    ?? 0).toString(),
        buy_diff_24k:   (admin.buy_diff_24k   ?? 0).toString(),
        buy_diff_2385k: (admin.buy_diff_2385k ?? 0).toString(),
        buy_diff_silver:(admin.buy_diff_silver?? 0).toString(),
        isActive:       admin.isActive      ?? true,
      });
    } else {
      setForm(EMPTY_FORM);
    }
    setErrors({});
  }, [open, admin, isEdit]);

  // Real-time validation
  const validateField = (key, value) => {
    let err = "";
    switch (key) {
      case "name":
        if (!value.trim()) err = "Full name is required";
        else if (value.trim().length < 2) err = "Name must be at least 2 characters";
        break;
      case "email":
        if (!value.trim()) err = "Email address is required";
        else if (!/\S+@\S+\.\S+/.test(value)) err = "Please enter a valid email address";
        break;
      case "password":
        if (!isEdit && !value) err = "Password is required";
        else if (value && value.length < 8) err = "Password must be at least 8 characters";
        break;
      case "shopName":
        if (!value.trim()) err = "Shop name is required";
        else if (value.trim().length < 2) err = "Shop name must be at least 2 characters";
        break;
      case "phoneNumber":
        err = validatePhoneNumber(value);
        break;
      case "whatsappNumber":
        err = validateWhatsAppNumber(value);
        break;
      case "diff_24k":
      case "diff_2385k":
      case "diff_silver":
      case "buy_diff_24k":
      case "buy_diff_2385k":
      case "buy_diff_silver":
        if (value !== "" && isNaN(Number(value))) err = "Must be a valid number";
        break;
      default: break;
    }
    setErrors((prev) => ({ ...prev, [key]: err }));
    return !err;
  };

   const set = (k) => (e) => {
    // Handle both event objects and direct values
    const val = (e && e.target && e.target.value !== undefined) ? e.target.value : e;
    setForm((f) => ({ ...f, [k]: val }));
    // Only validate if field has been touched (has value or was previously validated)
    if (errors[k] !== undefined || val) {
      validateField(k, val);
    }
  };

  const validate = () => {
    const allErrors = {};
    Object.entries(form).forEach(([key, value]) => {
      if (key === "password" && isEdit && !value) return;
      let err = "";
      switch (key) {
        case "name": if (!value.trim()) err = "Full name is required"; else if (value.trim().length < 2) err = "Name must be at least 2 characters"; break;
        case "email": if (!value.trim()) err = "Email address is required"; else if (!/\S+@\S+\.\S+/.test(value)) err = "Please enter a valid email address"; break;
        case "password": if (!isEdit && !value) err = "Password is required"; else if (value && value.length < 8) err = "Password must be at least 8 characters"; break;
        case "shopName": if (!value.trim()) err = "Shop name is required"; else if (value.trim().length < 2) err = "Shop name must be at least 2 characters"; break;
        case "phoneNumber": err = validatePhoneNumber(value); break;
        case "whatsappNumber": err = validateWhatsAppNumber(value); break;
        case "diff_24k": case "diff_2385k": case "diff_silver": case "buy_diff_24k": case "buy_diff_2385k": case "buy_diff_silver":
          if (value !== "" && isNaN(Number(value))) err = "Must be a valid number"; break;
        default: break;
      }
      if (err) allErrors[key] = err;
    });
    setErrors(allErrors);
    return !Object.keys(allErrors).length;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = {
        name:           form.name.trim(),
        email:          form.email.trim(),
        shopName:       form.shopName.trim(),
        phoneNumber:    form.phoneNumber.trim()    || undefined,
        whatsappNumber: form.whatsappNumber.trim() || undefined,
        address:        form.address.trim()        || undefined,
        city:           form.city.trim()           || undefined,
        diff_24k:       Number(form.diff_24k || 0),
        diff_2385k:     Number(form.diff_2385k || 0),
        diff_silver:    Number(form.diff_silver || 0),
        buy_diff_24k:   Number(form.buy_diff_24k || 0),
        buy_diff_2385k: Number(form.buy_diff_2385k || 0),
        buy_diff_silver:Number(form.buy_diff_silver || 0),
        isActive:       form.isActive,
      };
      if (!isEdit) payload.password = form.password;
      else if (form.password) payload.password = form.password;

      if (isEdit) {
        await saAPI.updateAdmin(admin._id ?? admin.id, payload);
        showToast(`${form.shopName} updated successfully.`);
      } else {
        await saAPI.createAdmin(payload);
        showToast(`${form.shopName} created successfully.`);
      }
      onSaved();
      onClose();
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to save admin.", "error");
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center p-4" style={{ overflow: "hidden" }}>
      {/* Fixed backdrop that covers entire viewport */}
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      {/* Scrollable modal container */}
      <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-2xl my-4" style={{ maxHeight: "calc(100vh - 32px)", overflow: "hidden", display: "flex", flexDirection: "column" }}>
        {/* Fixed header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600">
              <Ico d={isEdit ? ICONS.edit : ICONS.plus} className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-gray-900">{isEdit ? "Edit Shop Admin" : "Create Shop Admin"}</h2>
              <p className="text-xs text-gray-400 mt-0.5">{isEdit ? `Editing ${admin.shopName}` : "Add a new shop to the network"}</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-xl hover:bg-gray-100 flex items-center justify-center text-gray-400 transition">
            <Ico d={ICONS.close} className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto flex-1">
          <form onSubmit={handleSubmit} className="p-6 space-y-5" noValidate>
            {/* Account Details */}
            <div>
              <p className="text-xs font-black uppercase tracking-[0.2em] text-gray-400 mb-3">Account Details</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <TextInput label="Full Name" value={form.name} onChange={set("name")} placeholder="Ahmed Khan" required error={errors.name} />
                <TextInput label="Email Address" icon={ICONS.mail} value={form.email} onChange={set("email")} placeholder="admin@shop.com" required error={errors.email} type="email" />
                <PasswordInput
                  label={isEdit ? "New Password (leave blank to keep)" : "Password"}
                  value={form.password} onChange={set("password")}
                  placeholder={isEdit ? "Leave blank to keep current" : "Min 8 characters"}
                  required={!isEdit} error={errors.password}
                />
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Status</label>
                  <div className="flex gap-3">
                    {[true, false].map((val) => (
                      <button key={String(val)} type="button"
                        onClick={() => setForm((f) => ({ ...f, isActive: val }))}
                        className={`flex-1 py-2.5 rounded-xl border-2 text-sm font-bold transition
                          ${form.isActive === val
                            ? val ? "border-emerald-400 bg-emerald-50 text-emerald-700" : "border-red-400 bg-red-50 text-red-600"
                            : "border-gray-200 text-gray-400 hover:border-gray-300"}`}>
                        {val ? "Active" : "Inactive"}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Shop Details */}
            <div>
              <p className="text-xs font-black uppercase tracking-[0.2em] text-gray-400 mb-3">Shop Details</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <TextInput label="Shop Name" icon={ICONS.shop} value={form.shopName} onChange={set("shopName")} placeholder="Gold Palace Karachi" required error={errors.shopName} />
                <TextInput label="City" icon={ICONS.city} value={form.city} onChange={set("city")} placeholder="Karachi" />
                <PhoneInput label="Phone Number" value={form.phoneNumber} onChange={set("phoneNumber")} required error={errors.phoneNumber} />
                <WhatsAppInput label="WhatsApp Number" value={form.whatsappNumber} onChange={set("whatsappNumber")} error={errors.whatsappNumber} />
                <div className="sm:col-span-2">
                  <TextInput label="Address" value={form.address} onChange={set("address")} placeholder="Shop #12, Gold Market, Saddar" />
                </div>
              </div>
            </div>

            {/* Sell Price Markups */}
            <div>
              <p className="text-xs font-black uppercase tracking-[0.2em] text-gray-400 mb-3">Sell Price Markups (PKR/tola) — Customer Buys</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <TextInput label="24K Sell Diff" value={form.diff_24k} onChange={set("diff_24k")} placeholder="0" error={errors.diff_24k} />
                <TextInput label="23.85K Sell Diff" value={form.diff_2385k} onChange={set("diff_2385k")} placeholder="0" error={errors.diff_2385k} />
                <TextInput label="Silver Sell Diff" value={form.diff_silver} onChange={set("diff_silver")} placeholder="0" error={errors.diff_silver} />
              </div>
            </div>

            {/* Buy Price Differences */}
            <div>
              <p className="text-xs font-black uppercase tracking-[0.2em] text-gray-400 mb-3">Buy Price Differences (PKR/tola) — Customer Sells</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <TextInput label="24K Buy Diff" value={form.buy_diff_24k} onChange={set("buy_diff_24k")} placeholder="0" error={errors.buy_diff_24k} />
                <TextInput label="23.85K Buy Diff" value={form.buy_diff_2385k} onChange={set("buy_diff_2385k")} placeholder="0" error={errors.buy_diff_2385k} />
                <TextInput label="Silver Buy Diff" value={form.buy_diff_silver} onChange={set("buy_diff_silver")} placeholder="0" error={errors.buy_diff_silver} />
              </div>
            </div>
          </form>
        </div>

        {/* Fixed footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-100 shrink-0 bg-white rounded-b-3xl">
          <button type="button" onClick={onClose}
            className="px-5 py-2.5 border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50 transition">
            Cancel
          </button>
          <button type="button" onClick={handleSubmit} disabled={saving}
            className="px-7 py-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white font-black text-sm rounded-xl shadow-sm transition">
            {saving ? "Saving…" : isEdit ? "Save Changes" : "Create Admin"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── View Admin Modal ─────────────────────────────────────────────────────────

function ViewAdminModal({ admin, open, onClose, onEdit, onToggle, onDelete, toggling, deleting }) {
  const [shopPrices, setShopPrices] = useState(null);
  const [loadingPrices, setLoadingPrices] = useState(false);

  useEffect(() => {
    if (!open || !admin) return;
    const fetchPrices = async () => {
      setLoadingPrices(true);
      try {
        const res = await saAPI.getDashboard();
        setShopPrices(res.data?.livePrices || res.data);
      } catch (err) {
        console.error("Failed to load prices for view modal", err);
      } finally {
        setLoadingPrices(false);
      }
    };
    fetchPrices();
  }, [open, admin?._id]);

  if (!open || !admin) return null;

  const gold = shopPrices?.gold;
  const silver = shopPrices?.silver;
  const currencies = shopPrices?.currencies?.adjusted ?? shopPrices?.currencies ?? {};

  const finalSell24k = gold?.basePricePerTolaPKR != null ? gold.basePricePerTolaPKR + (admin.diff_24k ?? 0) : null;
  const base2385 = gold?.base2385PerTolaPKR ?? (gold?.basePricePerTolaPKR != null ? Math.round(gold.basePricePerTolaPKR * (23.85 / 24)) : null);
  const finalSell2385k = base2385 != null ? base2385 + (admin.diff_2385k ?? 0) : null;
  const finalSellSilver = silver?.basePricePerTolaPKR != null ? silver.basePricePerTolaPKR + (admin.diff_silver ?? 0) : null;
  const finalBuy24k = gold?.basePricePerTolaPKR != null ? gold.basePricePerTolaPKR + (admin.buy_diff_24k ?? 0) : null;
  const finalBuy2385k = base2385 != null ? base2385 + (admin.buy_diff_2385k ?? 0) : null;
  const finalBuySilver = silver?.basePricePerTolaPKR != null ? silver.basePricePerTolaPKR + (admin.buy_diff_silver ?? 0) : null;

  const Row = ({ icon, label, value }) =>
    value ? (
      <div className="flex items-start gap-3 py-2.5 border-b border-gray-50">
        <div className="w-7 h-7 rounded-lg bg-gray-50 flex items-center justify-center text-gray-400 shrink-0 mt-0.5">
          <Ico d={icon} className="w-3.5 h-3.5" />
        </div>
        <div>
          <p className="text-xs text-gray-400 font-medium">{label}</p>
          <p className="text-sm font-semibold text-gray-800 mt-0.5">{value}</p>
        </div>
      </div>
    ) : null;

  const PriceBadge = ({ label, final, live, diff, type, bg, border, title }) => (
    <div className={`bg-linear-to-br ${bg} border ${border} rounded-xl p-3`}>
      <div className="flex items-center justify-between mb-1">
        <p className={`text-[11px] font-bold uppercase tracking-widest ${title}`}>{label}</p>
        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md ${type === "sell" ? "bg-amber-100 text-amber-700" : "bg-blue-100 text-blue-700"}`}>
          {type === "sell" ? "SELL" : "BUY"}
        </span>
      </div>
      <p className="text-xl font-black text-gray-900">PKR {fmt(final)}</p>
      <p className="text-[10px] text-gray-400 mb-2">per tola</p>
      <div className="pt-2 border-t border-white/50 space-y-1">
        <div className="flex justify-between text-[10px]">
          <span className="text-gray-400">Live rate</span>
          <span className="font-semibold text-gray-700">PKR {fmt(live)}</span>
        </div>
        <div className="flex justify-between text-[10px]">
          <span className="text-gray-400">{type === "sell" ? "Markup" : "Difference"}</span>
          <span className={`font-semibold ${diff > 0 ? "text-emerald-600" : diff < 0 ? "text-red-500" : "text-gray-400"}`}>
            {diff > 0 ? "+" : ""}PKR {fmt(diff)}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center p-4" style={{ overflow: "hidden" }}>
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-2xl my-4" style={{ maxHeight: "calc(100vh - 32px)", overflow: "hidden", display: "flex", flexDirection: "column" }}>
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 shrink-0">
          <div className="flex items-center gap-3">
            {admin.shopLogo ? (
              <img src={admin.shopLogo} alt={admin.shopName} className="w-10 h-10 rounded-xl object-cover border border-gray-100 shrink-0" />
            ) : (
              <div className={`w-10 h-10 rounded-xl bg-linear-to-br ${avatarColor(admin.name)} flex items-center justify-center shrink-0`}>
                <span className="text-white font-black text-sm">{initials(admin.name)}</span>
              </div>
            )}
            <div>
              <h2 className="text-base font-black text-gray-900">{admin.shopName}</h2>
              <p className="text-xs text-gray-400">{admin.name}</p>
            </div>
            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-bold
              ${admin.isActive ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${admin.isActive ? "bg-emerald-500" : "bg-red-400"}`} />
              {admin.isActive ? "Active" : "Inactive"}
            </span>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-xl hover:bg-gray-100 flex items-center justify-center text-gray-400 transition">
            <Ico d={ICONS.close} className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 p-6 space-y-5">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-gray-400 mb-2">Contact Info</p>
            <Row icon={ICONS.mail}  label="Email"    value={admin.email} />
            <Row icon={ICONS.phone} label="Phone"    value={admin.phoneNumber} />
            <Row icon={ICONS.phone} label="WhatsApp" value={admin.whatsappNumber} />
            <Row icon={ICONS.city}  label="City"     value={admin.city} />
            <Row icon={ICONS.shop}  label="Address"  value={admin.address} />
          </div>

          {loadingPrices ? (
            <div className="text-center py-8">
              <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs text-gray-400 mt-2">Loading live prices…</p>
            </div>
          ) : (
            <>
              <div>
                <p className="text-xs font-black uppercase tracking-[0.2em] text-gray-400 mb-3 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-amber-400" /> Sell Prices (Customer Buys)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <PriceBadge label="24K Gold" final={finalSell24k} live={gold?.basePricePerTolaPKR} diff={admin.diff_24k ?? 0} type="sell" bg="from-amber-50 to-yellow-50" border="border-amber-200" title="text-amber-700" />
                  <PriceBadge label="23.85K Gold" final={finalSell2385k} live={base2385} diff={admin.diff_2385k ?? 0} type="sell" bg="from-orange-50 to-amber-50" border="border-amber-200" title="text-amber-700" />
                  <PriceBadge label="Silver 999" final={finalSellSilver} live={silver?.basePricePerTolaPKR} diff={admin.diff_silver ?? 0} type="sell" bg="from-slate-50 to-gray-100" border="border-slate-200" title="text-slate-600" />
                </div>
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-[0.2em] text-gray-400 mb-3 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-blue-400" /> Buy Prices (Customer Sells to Shop)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <PriceBadge label="24K Gold" final={finalBuy24k} live={gold?.basePricePerTolaPKR} diff={admin.buy_diff_24k ?? 0} type="buy" bg="from-blue-50 to-sky-100" border="border-blue-200" title="text-blue-700" />
                  <PriceBadge label="23.85K Gold" final={finalBuy2385k} live={base2385} diff={admin.buy_diff_2385k ?? 0} type="buy" bg="from-sky-50 to-blue-100" border="border-sky-200" title="text-sky-700" />
                  <PriceBadge label="Silver 999" final={finalBuySilver} live={silver?.basePricePerTolaPKR} diff={admin.buy_diff_silver ?? 0} type="buy" bg="from-cyan-50 to-blue-50" border="border-cyan-200" title="text-cyan-700" />
                </div>
              </div>
              {Object.keys(currencies).length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs font-black uppercase tracking-[0.2em] text-gray-400 mb-2 flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400" /> Currency Sell Rates
                    </p>
                    <div className="bg-amber-50/30 border border-amber-100 rounded-xl p-3 space-y-2">
                      {Object.entries(currencies).map(([code, info]) => {
                        const meta = CURRENCY_META[code];
                        const rate = info?.adjustedRate ?? info?.rate ?? null;
                        const diff = info?.difference ?? 0;
                        return (
                          <div key={`vsell-${code}`} className="flex items-center justify-between text-xs">
                            <div className="flex items-center gap-2"><span className="text-base">{meta?.flag ?? "🌐"}</span><span className="font-bold text-gray-700">{code}</span></div>
                            <div className="text-right">
                              <span className="font-mono font-bold text-gray-900">{rate != null ? `PKR ${fmt(rate, 2)}` : "—"}</span>
                              {diff !== 0 && <span className={`ml-1.5 text-[10px] font-bold ${diff > 0 ? "text-emerald-600" : "text-red-500"}`}>({diff > 0 ? "+" : ""}{fmt(diff, 2)})</span>}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-black uppercase tracking-[0.2em] text-gray-400 mb-2 flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-400" /> Currency Buy Rates
                    </p>
                    <div className="bg-blue-50/30 border border-blue-100 rounded-xl p-3 space-y-2">
                      {Object.entries(currencies).map(([code, info]) => {
                        const meta = CURRENCY_META[code];
                        const rate = info?.buyRate ?? null;
                        const diff = info?.buy_difference ?? 0;
                        return (
                          <div key={`vbuy-${code}`} className="flex items-center justify-between text-xs">
                            <div className="flex items-center gap-2"><span className="text-base">{meta?.flag ?? "🌐"}</span><span className="font-bold text-gray-700">{code}</span></div>
                            <div className="text-right">
                              <span className="font-mono font-bold text-gray-900">{rate != null ? `PKR ${fmt(rate, 2)}` : "—"}</span>
                              {diff !== 0 && <span className={`ml-1.5 text-[10px] font-bold ${diff < 0 ? "text-red-500" : "text-emerald-600"}`}>({diff > 0 ? "+" : ""}{fmt(diff, 2)})</span>}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
              {(admin.totalSales != null || admin.totalPurchases != null) && (
                <div>
                  <p className="text-xs font-black uppercase tracking-[0.2em] text-gray-400 mb-2">Performance</p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 text-center">
                      <p className="text-base font-black text-blue-700">PKR {fmt(admin.totalSales)}</p>
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Total Sales</p>
                    </div>
                    <div className="bg-purple-50 border border-purple-100 rounded-xl p-3 text-center">
                      <p className="text-base font-black text-purple-700">PKR {fmt(admin.totalPurchases)}</p>
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Total Purchases</p>
                    </div>
                    <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3 text-center">
                      <p className="text-base font-black text-emerald-700">{admin.salesCount ?? "—"}</p>
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Sales Orders</p>
                    </div>
                    <div className="bg-orange-50 border border-orange-100 rounded-xl p-3 text-center">
                      <p className="text-base font-black text-orange-700">{admin.purchasesCount ?? "—"}</p>
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Purchase Orders</p>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <div className="px-6 py-4 border-t border-gray-100 shrink-0 flex gap-3 bg-white rounded-b-3xl">
          <button onClick={() => onToggle(admin)} disabled={toggling}
            className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition disabled:opacity-60
              ${admin.isActive ? "bg-red-50 text-red-600 hover:bg-red-100 border border-red-200" : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200"}`}>
            {toggling ? "…" : admin.isActive ? "Deactivate" : "Activate"}
          </button>
          <button onClick={() => { onClose(); onEdit(admin); }}
            className="flex-1 py-2.5 rounded-xl text-sm font-bold bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 transition">
            Edit
          </button>
          <button onClick={() => onDelete(admin)} disabled={deleting}
            className="flex-1 py-2.5 rounded-xl text-sm font-bold bg-gray-900 text-white hover:bg-gray-700 transition disabled:opacity-60">
            {deleting ? "…" : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Admin card ───────────────────────────────────────────────────────────────

function AdminCard({ admin, onView, onEdit, onToggle, onDelete, toggling, deleting }) {
  const diffs = [
    { label: "24K Sell", val: admin.diff_24k ?? 0 },
    { label: "23.85K Sell", val: admin.diff_2385k ?? 0 },
    { label: "Ag Sell", val: admin.diff_silver ?? 0 },
  ];

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5 overflow-hidden group">
      <div className={`h-1 w-full ${admin.isActive ? "bg-linear-to-r from-emerald-400 to-teal-400" : "bg-linear-to-r from-red-300 to-rose-300"}`} />
      <div className="p-5">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            {admin.shopLogo ? (
              <img src={admin.shopLogo} alt={admin.shopName} className="w-12 h-12 rounded-2xl object-cover border border-gray-100 shrink-0" />
            ) : (
              <div className={`w-12 h-12 rounded-2xl bg-linear-to-br ${avatarColor(admin.name)} flex items-center justify-center shrink-0`}>
                <span className="text-white font-black text-base">{initials(admin.name)}</span>
              </div>
            )}
            <div className="min-w-0">
              <p className="font-black text-gray-900 text-sm truncate">{admin.shopName}</p>
              <p className="text-xs text-gray-500 truncate">{admin.name}</p>
            </div>
          </div>
          <span className={`shrink-0 text-xs font-bold px-2 py-1 rounded-lg ${admin.isActive ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-500"}`}>
            {admin.isActive ? "Active" : "Off"}
          </span>
        </div>
        <div className="space-y-1.5 mb-4">
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <Ico d={ICONS.mail} className="w-3.5 h-3.5 shrink-0 text-gray-300" />
            <span className="truncate">{admin.email}</span>
          </div>
          {admin.city && <div className="flex items-center gap-2 text-xs text-gray-500"><Ico d={ICONS.city} className="w-3.5 h-3.5 shrink-0 text-gray-300" /><span>{admin.city}</span></div>}
          {admin.phoneNumber && <div className="flex items-center gap-2 text-xs text-gray-500"><Ico d={ICONS.phone} className="w-3.5 h-3.5 shrink-0 text-gray-300" /><span>{admin.phoneNumber}</span></div>}
        </div>
        <div className="flex gap-1.5 mb-4">
          {diffs.map(({ label, val }) => (
            <div key={label} className={`flex-1 rounded-xl px-2 py-1.5 text-center border ${val > 0 ? "bg-emerald-50 border-emerald-100" : val < 0 ? "bg-red-50 border-red-100" : "bg-gray-50 border-gray-100"}`}>
              <p className="text-[9px] text-gray-400 leading-tight">{label}</p>
              <p className={`text-[10px] font-black mt-0.5 ${val > 0 ? "text-emerald-700" : val < 0 ? "text-red-600" : "text-gray-400"}`}>{val > 0 ? "+" : ""}{fmt(val)}</p>
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <button onClick={() => onView(admin)} className="flex-1 py-2 rounded-xl bg-gray-50 hover:bg-gray-100 text-gray-600 text-xs font-bold transition flex items-center justify-center gap-1.5"><Ico d={ICONS.eye} className="w-3.5 h-3.5" /> View</button>
          <button onClick={() => onEdit(admin)} className="flex-1 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-bold transition flex items-center justify-center gap-1.5"><Ico d={ICONS.edit} className="w-3.5 h-3.5" /> Edit</button>
          <button onClick={() => onToggle(admin)} disabled={toggling === admin._id} className={`flex-1 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 disabled:opacity-50 ${admin.isActive ? "bg-red-50 hover:bg-red-100 text-red-600" : "bg-emerald-50 hover:bg-emerald-100 text-emerald-700"}`}>{toggling === admin._id ? "…" : admin.isActive ? "Deactivate" : "Activate"}</button>
          <button onClick={() => onDelete(admin)} disabled={deleting === admin._id} className="w-9 h-9 rounded-xl bg-gray-900 hover:bg-gray-700 text-white flex items-center justify-center transition disabled:opacity-50 shrink-0"><Ico d={ICONS.trash} className="w-3.5 h-3.5" /></button>
        </div>
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function AdminManagement() {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editAdmin, setEditAdmin] = useState(null);
  const [viewAdmin, setViewAdmin] = useState(null);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [confirm, setConfirm] = useState({ open: false, type: "", admin: null });
  const [toggling, setToggling] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [toast, setToast] = useState({ msg: "", type: "success" });
  const showToast = (msg, type = "success") => setToast({ msg, type });

  const fetchAdmins = useCallback(async (isRefresh = false) => {
    setError("");
    isRefresh ? setRefreshing(true) : setLoading(true);
    try {
      const res = await saAPI.getAdmins();
      setAdmins(res.data?.admins ?? res.data ?? []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load admins.");
    } finally {
      setLoading(false); setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchAdmins(); }, [fetchAdmins]);

  const filtered = admins.filter((a) => {
    const mf = filter === "all" || (filter === "active" && a.isActive) || (filter === "inactive" && !a.isActive);
    const q = search.toLowerCase();
    return mf && (!q || a.shopName?.toLowerCase().includes(q) || a.name?.toLowerCase().includes(q) || a.email?.toLowerCase().includes(q) || a.city?.toLowerCase().includes(q));
  });

  const handleToggle = async (admin) => {
    setToggling(admin._id ?? admin.id);
    try {
      await saAPI.toggleAdminStatus(admin._id ?? admin.id);
      showToast(`${admin.shopName} ${admin.isActive ? "deactivated" : "activated"}.`);
      await fetchAdmins(true);
      if (viewAdmin?._id === admin._id) setViewAdmin((d) => ({ ...d, isActive: !d.isActive }));
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to toggle status.", "error");
    } finally { setToggling(null); setConfirm({ open: false, type: "", admin: null }); }
  };

  const handleDelete = async () => {
    const admin = confirm.admin;
    setDeleting(admin._id ?? admin.id);
    try {
      await saAPI.deleteAdmin(admin._id ?? admin.id);
      showToast(`${admin.shopName} deleted.`);
      if (viewModalOpen && viewAdmin?._id === admin._id) setViewModalOpen(false);
      await fetchAdmins(true);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to delete admin.", "error");
    } finally { setDeleting(null); setConfirm({ open: false, type: "", admin: null }); }
  };

  const total = admins.length;
  const active = admins.filter((a) => a.isActive).length;
  const inactive = total - active;

  if (loading) return (<div className="flex items-center justify-center min-h-96"><div className="relative w-12 h-12"><div className="absolute inset-0 rounded-full border-2 border-amber-100" /><div className="absolute inset-0 rounded-full border-2 border-t-amber-500 animate-spin" /></div></div>);
  if (error) return (<div className="flex flex-col items-center justify-center min-h-96 gap-4 text-center"><div className="w-14 h-14 rounded-2xl bg-red-50 flex items-center justify-center text-red-400"><Ico d={ICONS.alert} className="w-7 h-7" /></div><div><p className="font-black text-gray-900 text-lg">Failed to load admins</p><p className="text-sm text-gray-500 mt-1">{error}</p></div><button onClick={() => fetchAdmins()} className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-sm font-bold rounded-xl transition">Try Again</button></div>);

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div><h1 className="text-2xl font-black text-gray-900 tracking-tight">Admin Management</h1><p className="text-sm text-gray-500 mt-0.5">Create, manage and monitor all shop admins</p></div>
        <div className="flex items-center gap-3">
          <button onClick={() => fetchAdmins(true)} disabled={refreshing} className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-sm font-semibold text-gray-700 shadow-sm transition disabled:opacity-50"><Ico d={ICONS.refresh} className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />{refreshing ? "Refreshing…" : "Refresh"}</button>
          <button onClick={() => { setEditAdmin(null); setModalOpen(true); }} className="flex items-center gap-2 px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-black shadow-sm transition"><Ico d={ICONS.plus} className="w-4 h-4" /> New Shop Admin</button>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-4">
        {[{ label: "Total Shops", value: total, color: "text-gray-900", bg: "bg-gray-50 border-gray-200" },{ label: "Active", value: active, color: "text-emerald-700", bg: "bg-emerald-50 border-emerald-200" },{ label: "Inactive", value: inactive, color: "text-red-600", bg: "bg-red-50 border-red-200" }].map(({ label, value, color, bg }) => (<div key={label} className={`rounded-2xl border ${bg} px-5 py-4 text-center`}><p className={`text-3xl font-black ${color}`}>{value}</p><p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">{label}</p></div>))}
      </div>
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"><Ico d={ICONS.search} className="w-4 h-4" /></span><input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by shop name, admin, email or city…" className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent transition placeholder-gray-300" /></div>
        <div className="flex gap-2">{["all", "active", "inactive"].map((f) => (<button key={f} onClick={() => setFilter(f)} className={`px-4 py-2.5 rounded-xl text-sm font-bold transition capitalize ${filter === f ? "bg-amber-500 text-white shadow-sm" : "bg-white border border-gray-200 text-gray-500 hover:border-amber-300"}`}>{f}</button>))}</div>
      </div>
      {filtered.length === 0 ? (<div className="text-center py-16"><div className="w-16 h-16 rounded-3xl bg-gray-50 flex items-center justify-center mx-auto mb-4 text-gray-200 p-4"><Ico d={ICONS.shop} className="w-full h-full" /></div><p className="font-bold text-gray-600">{search || filter !== "all" ? "No admins match your filters" : "No shop admins yet"}</p><p className="text-sm text-gray-400 mt-1">{search || filter !== "all" ? "Try adjusting your search or filter" : "Click 'New Shop Admin' to get started"}</p></div>) : (<div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">{filtered.map((admin) => (<AdminCard key={admin._id ?? admin.id} admin={admin} onView={(a) => { setViewAdmin(a); setViewModalOpen(true); }} onEdit={(a) => { setEditAdmin(a); setModalOpen(true); }} onToggle={(a) => setConfirm({ open: true, type: "toggle", admin: a })} onDelete={(a) => setConfirm({ open: true, type: "delete", admin: a })} toggling={toggling} deleting={deleting} />))}</div>)}
      {filtered.length > 0 && (<p className="text-xs text-gray-400 text-center">Showing {filtered.length} of {total} shop admin{total !== 1 ? "s" : ""}</p>)}
      <AdminModal open={modalOpen} admin={editAdmin} onClose={() => { setModalOpen(false); setEditAdmin(null); }} onSaved={() => fetchAdmins(true)} showToast={showToast} />
      <ViewAdminModal open={viewModalOpen} admin={viewAdmin} onClose={() => setViewModalOpen(false)} onEdit={(a) => { setViewModalOpen(false); setEditAdmin(a); setModalOpen(true); }} onToggle={(a) => setConfirm({ open: true, type: "toggle", admin: a })} onDelete={(a) => setConfirm({ open: true, type: "delete", admin: a })} toggling={toggling === viewAdmin?._id} deleting={deleting === viewAdmin?._id} />
      <ConfirmDialog open={confirm.open} title={confirm.type === "delete" ? "Delete Shop Admin" : confirm.admin?.isActive ? "Deactivate Admin" : "Activate Admin"} message={confirm.type === "delete" ? `This will permanently delete "${confirm.admin?.shopName}" and all their data.` : confirm.admin?.isActive ? `"${confirm.admin?.shopName}" will lose access immediately.` : `"${confirm.admin?.shopName}" will regain full access.`} confirmLabel={confirm.type === "delete" ? "Delete Permanently" : confirm.admin?.isActive ? "Deactivate" : "Activate"} confirmClass={confirm.type === "delete" ? "bg-red-600 hover:bg-red-700" : confirm.admin?.isActive ? "bg-red-500 hover:bg-red-600" : "bg-emerald-600 hover:bg-emerald-700"} onConfirm={confirm.type === "delete" ? handleDelete : () => handleToggle(confirm.admin)} onCancel={() => setConfirm({ open: false, type: "", admin: null })} loading={confirm.type === "delete" ? !!deleting : !!toggling} />
      <Toast msg={toast.msg} type={toast.type} onClose={() => setToast({ msg: "", type: "success" })} />
    </div>
  );
}