import { useState, useEffect, useCallback, useRef } from "react";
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
  toggle:  "M8 9l4-4 4 4m0 6l-4 4-4-4",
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
  // Silver droplet icon
  silver:  "M12 2C8 8 5 12 5 15.5a7 7 0 0014 0C19 12 16 8 12 2z",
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

function Field({ label, icon, error, required, children }) {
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
    </div>
  );
}

function TextInput({ icon, error, ...props }) {
  return (
    <Field label={props.label} icon={icon} error={error} required={props.required}>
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

// ─── Admin form modal ─────────────────────────────────────────────────────────

const EMPTY_FORM = {
  name: "", email: "", password: "", shopName: "",
  phoneNumber: "", whatsappNumber: "", address: "", city: "",
  diff_24k: "0", diff_2385k: "0", diff_silver: "0",   // ✅ silver 999
  isActive: true,
};

function AdminModal({ open, admin, onClose, onSaved, showToast }) {
  const isEdit = !!admin;
  const [form, setForm]     = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (isEdit) {
      setForm({
        name:           admin.name          ?? "",
        email:          admin.email         ?? "",
        password:       "",
        shopName:       admin.shopName      ?? "",
        phoneNumber:    admin.phoneNumber   ?? "",
        whatsappNumber: admin.whatsappNumber ?? "",
        address:        admin.address       ?? "",
        city:           admin.city          ?? "",
        diff_24k:       (admin.diff_24k    ?? 0).toString(),
        diff_2385k:     (admin.diff_2385k  ?? 0).toString(),
        diff_silver:    (admin.diff_silver ?? 0).toString(),   // ✅
        isActive:       admin.isActive      ?? true,
      });
    } else {
      setForm(EMPTY_FORM);
    }
    setErrors({});
  }, [open, admin]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const validate = () => {
    const errs = {};
    if (!form.name.trim())     errs.name     = "Name is required";
    if (!form.email.trim())    errs.email    = "Email is required";
    else if (!/\S+@\S+\.\S+/.test(form.email)) errs.email = "Invalid email";
    if (!isEdit && !form.password) errs.password = "Password is required";
    if (!isEdit && form.password && form.password.length < 8) errs.password = "Min 8 characters";
    if (!form.shopName.trim()) errs.shopName = "Shop name is required";
    if (isNaN(Number(form.diff_24k)))    errs.diff_24k    = "Must be a number";
    if (isNaN(Number(form.diff_2385k)))  errs.diff_2385k  = "Must be a number";
    if (isNaN(Number(form.diff_silver))) errs.diff_silver = "Must be a number";  // ✅
    setErrors(errs);
    return !Object.keys(errs).length;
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
        diff_24k:       Number(form.diff_24k),
        diff_2385k:     Number(form.diff_2385k),
        diff_silver:    Number(form.diff_silver),   // ✅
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
    <div className="fixed inset-0 z-40 flex items-start justify-center p-4 overflow-y-auto">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-2xl my-8">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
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

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Section: Account */}
          <div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-gray-400 mb-3">Account Details</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <TextInput label="Full Name" value={form.name} onChange={set("name")} placeholder="Ahmed Khan" required error={errors.name} />
              <TextInput label="Email Address" icon={ICONS.mail} value={form.email} onChange={set("email")} placeholder="admin@shop.com" required error={errors.email} type="email" />
              <PasswordInput
                label={isEdit ? "New Password (leave blank to keep)" : "Password"}
                value={form.password}
                onChange={set("password")}
                placeholder={isEdit ? "Leave blank to keep current" : "Min 8 characters"}
                required={!isEdit}
                error={errors.password}
              />
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Status</label>
                <div className="flex gap-3">
                  {[true, false].map((val) => (
                    <button
                      key={String(val)}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, isActive: val }))}
                      className={`flex-1 py-2.5 rounded-xl border-2 text-sm font-bold transition
                        ${form.isActive === val
                          ? val ? "border-emerald-400 bg-emerald-50 text-emerald-700" : "border-red-400 bg-red-50 text-red-600"
                          : "border-gray-200 text-gray-400 hover:border-gray-300"}`}
                    >
                      {val ? "Active" : "Inactive"}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Section: Shop */}
          <div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-gray-400 mb-3">Shop Details</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <TextInput label="Shop Name" icon={ICONS.shop} value={form.shopName} onChange={set("shopName")} placeholder="Gold Palace Karachi" required error={errors.shopName} />
              <TextInput label="City" icon={ICONS.city} value={form.city} onChange={set("city")} placeholder="Karachi" error={errors.city} />
              <TextInput label="Phone Number" icon={ICONS.phone} value={form.phoneNumber} onChange={set("phoneNumber")} placeholder="+92 300 1234567" error={errors.phoneNumber} />
              <TextInput label="WhatsApp Number" icon={ICONS.phone} value={form.whatsappNumber} onChange={set("whatsappNumber")} placeholder="+92 300 1234567" error={errors.whatsappNumber} />
              <div className="sm:col-span-2">
                <TextInput label="Address" value={form.address} onChange={set("address")} placeholder="Shop #12, Gold Market, Saddar" error={errors.address} />
              </div>
            </div>
          </div>

          {/* Section: Price diffs — Gold + Silver */}
          <div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-gray-400 mb-3">Price Markup (PKR / tola)</p>

            {/* Gold row */}
            <p className="text-xs font-semibold text-amber-600 mb-2 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />
              Gold
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
              <TextInput label="24K Difference" value={form.diff_24k} onChange={set("diff_24k")} placeholder="0" error={errors.diff_24k} />
              <TextInput label="23.85K Difference" value={form.diff_2385k} onChange={set("diff_2385k")} placeholder="0" error={errors.diff_2385k} />
            </div>

            {/* Silver row */}
            <p className="text-xs font-semibold text-slate-500 mb-2 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-slate-400 inline-block" />
              Silver 999
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <TextInput label="Silver 999 Difference" value={form.diff_silver} onChange={set("diff_silver")} placeholder="0" error={errors.diff_silver} />
              {/* spacer to keep grid balanced */}
              <div className="hidden sm:block" />
            </div>

            <p className="text-xs text-gray-400 mt-3">
              These markups are applied on top of the super admin's global price differences for this shop's customers.
            </p>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-gray-100">
            <button type="button" onClick={onClose}
              className="px-5 py-2.5 border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50 transition">
              Cancel
            </button>
            <button type="submit" disabled={saving}
              className="px-7 py-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white font-black text-sm rounded-xl shadow-sm transition">
              {saving ? "Saving…" : isEdit ? "Save Changes" : "Create Admin"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Admin detail drawer ──────────────────────────────────────────────────────

function AdminDrawer({ admin, open, onClose, onEdit, onToggle, onDelete, toggling, deleting }) {
  if (!open || !admin) return null;

  const Row = ({ icon, label, value }) =>
    value ? (
      <div className="flex items-start gap-3 py-3 border-b border-gray-50">
        <div className="w-7 h-7 rounded-lg bg-gray-50 flex items-center justify-center text-gray-400 shrink-0 mt-0.5">
          <Ico d={icon} className="w-3.5 h-3.5" />
        </div>
        <div>
          <p className="text-xs text-gray-400 font-medium">{label}</p>
          <p className="text-sm font-semibold text-gray-800 mt-0.5">{value}</p>
        </div>
      </div>
    ) : null;

  // Helper for a diff chip
  const DiffChip = ({ label, val, accent }) => (
    <div className={`rounded-xl p-3 border ${
      val > 0
        ? "bg-emerald-50 border-emerald-100"
        : val < 0
        ? "bg-red-50 border-red-100"
        : "bg-gray-50 border-gray-100"
    }`}>
      <p className="text-xs text-gray-500 font-medium">{label}</p>
      <p className={`text-base font-black mt-0.5 ${
        val > 0 ? "text-emerald-700" : val < 0 ? "text-red-600" : "text-gray-500"
      }`}>
        {val > 0 ? "+" : ""}{fmt(val)}
      </p>
    </div>
  );

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-end">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white h-full w-full max-w-md shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between shrink-0">
          <p className="font-black text-gray-900">Shop Admin Details</p>
          <button onClick={onClose} className="w-8 h-8 rounded-xl hover:bg-gray-100 flex items-center justify-center text-gray-400 transition">
            <Ico d={ICONS.close} className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Avatar + name */}
          <div className="flex items-center gap-4">
            {admin.shopLogo ? (
              <img src={admin.shopLogo} alt={admin.shopName} className="w-16 h-16 rounded-2xl object-cover border border-gray-100" />
            ) : (
              <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${avatarColor(admin.name)} flex items-center justify-center shrink-0`}>
                <span className="text-white font-black text-xl">{initials(admin.name)}</span>
              </div>
            )}
            <div>
              <p className="text-xl font-black text-gray-900">{admin.shopName}</p>
              <p className="text-sm text-gray-500">{admin.name}</p>
              <span className={`inline-flex items-center gap-1 mt-1.5 px-2.5 py-1 rounded-xl text-xs font-bold
                ${admin.isActive ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${admin.isActive ? "bg-emerald-500" : "bg-red-400"}`} />
                {admin.isActive ? "Active" : "Inactive"}
              </span>
            </div>
          </div>

          {/* Contact */}
          <div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-gray-400 mb-2">Contact</p>
            <Row icon={ICONS.mail}  label="Email"    value={admin.email} />
            <Row icon={ICONS.phone} label="Phone"    value={admin.phoneNumber} />
            <Row icon={ICONS.phone} label="WhatsApp" value={admin.whatsappNumber} />
            <Row icon={ICONS.city}  label="City"     value={admin.city} />
            <Row icon={ICONS.shop}  label="Address"  value={admin.address} />
          </div>

          {/* Price Markup — Gold */}
          <div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-gray-400 mb-2">
              Gold Markup (PKR/tola)
            </p>
            <div className="grid grid-cols-2 gap-3">
              <DiffChip label="24K Diff"     val={admin.diff_24k   ?? 0} />
              <DiffChip label="23.85K Diff"  val={admin.diff_2385k ?? 0} />
            </div>
          </div>

          {/* Price Markup — Silver 999 */}
          <div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-gray-400 mb-2">
              Silver 999 Markup (PKR/tola)
            </p>
            <div className="grid grid-cols-2 gap-3">
              <DiffChip label="Silver 999 Diff" val={admin.diff_silver ?? 0} />
              {/* empty cell to keep visual balance */}
              <div />
            </div>
          </div>

          {/* Performance */}
          {(admin.totalSales != null || admin.totalPurchases != null) && (
            <div>
              <p className="text-xs font-black uppercase tracking-[0.2em] text-gray-400 mb-2">Performance</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-blue-50 border border-blue-100 rounded-xl p-3">
                  <p className="text-xs text-gray-500 font-medium">Total Sales</p>
                  <p className="text-base font-black text-blue-700 mt-0.5">PKR {fmt(admin.totalSales)}</p>
                </div>
                <div className="bg-purple-50 border border-purple-100 rounded-xl p-3">
                  <p className="text-xs text-gray-500 font-medium">Total Purchases</p>
                  <p className="text-base font-black text-purple-700 mt-0.5">PKR {fmt(admin.totalPurchases)}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Action footer */}
        <div className="px-6 py-4 border-t border-gray-100 shrink-0 flex gap-3">
          <button
            onClick={() => onToggle(admin)}
            disabled={toggling}
            className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition disabled:opacity-60
              ${admin.isActive ? "bg-red-50 text-red-600 hover:bg-red-100 border border-red-200" : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200"}`}
          >
            {toggling ? "…" : admin.isActive ? "Deactivate" : "Activate"}
          </button>
          <button
            onClick={() => { onClose(); onEdit(admin); }}
            className="flex-1 py-2.5 rounded-xl text-sm font-bold bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 transition"
          >
            Edit
          </button>
          <button
            onClick={() => onDelete(admin)}
            disabled={deleting}
            className="flex-1 py-2.5 rounded-xl text-sm font-bold bg-gray-900 text-white hover:bg-gray-700 transition disabled:opacity-60"
          >
            {deleting ? "…" : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Admin card ───────────────────────────────────────────────────────────────

function AdminCard({ admin, onView, onEdit, onToggle, onDelete, toggling, deleting }) {
  // All three diffs for the card badges
  const diffs = [
    { label: "24K",      val: admin.diff_24k    ?? 0 },
    { label: "23.85K",   val: admin.diff_2385k  ?? 0 },
    { label: "Ag 999",   val: admin.diff_silver ?? 0 },   // ✅ silver 999
  ];

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5 overflow-hidden group">
      {/* Status bar */}
      <div className={`h-1 w-full ${admin.isActive ? "bg-gradient-to-r from-emerald-400 to-teal-400" : "bg-gradient-to-r from-red-300 to-rose-300"}`} />

      <div className="p-5">
        {/* Avatar + name */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            {admin.shopLogo ? (
              <img src={admin.shopLogo} alt={admin.shopName} className="w-12 h-12 rounded-2xl object-cover border border-gray-100 shrink-0" />
            ) : (
              <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${avatarColor(admin.name)} flex items-center justify-center shrink-0`}>
                <span className="text-white font-black text-base">{initials(admin.name)}</span>
              </div>
            )}
            <div className="min-w-0">
              <p className="font-black text-gray-900 text-sm truncate">{admin.shopName}</p>
              <p className="text-xs text-gray-500 truncate">{admin.name}</p>
            </div>
          </div>
          <span className={`shrink-0 text-xs font-bold px-2 py-1 rounded-lg
            ${admin.isActive ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-500"}`}>
            {admin.isActive ? "Active" : "Off"}
          </span>
        </div>

        {/* Info rows */}
        <div className="space-y-1.5 mb-4">
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <Ico d={ICONS.mail} className="w-3.5 h-3.5 shrink-0 text-gray-300" />
            <span className="truncate">{admin.email}</span>
          </div>
          {admin.city && (
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <Ico d={ICONS.city} className="w-3.5 h-3.5 shrink-0 text-gray-300" />
              <span>{admin.city}</span>
            </div>
          )}
          {admin.phoneNumber && (
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <Ico d={ICONS.phone} className="w-3.5 h-3.5 shrink-0 text-gray-300" />
              <span>{admin.phoneNumber}</span>
            </div>
          )}
        </div>

        {/* Price diffs — 24K | 23.85K | Ag 999 */}
        <div className="flex gap-1.5 mb-4">
          {diffs.map(({ label, val }) => (
            <div key={label} className={`flex-1 rounded-xl px-2 py-1.5 text-center border
              ${val > 0 ? "bg-emerald-50 border-emerald-100" : val < 0 ? "bg-red-50 border-red-100" : "bg-gray-50 border-gray-100"}`}>
              <p className="text-[10px] text-gray-400 leading-tight">{label}</p>
              <p className={`text-xs font-black mt-0.5 ${val > 0 ? "text-emerald-700" : val < 0 ? "text-red-600" : "text-gray-400"}`}>
                {val > 0 ? "+" : ""}{fmt(val)}
              </p>
            </div>
          ))}
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          <button onClick={() => onView(admin)}
            className="flex-1 py-2 rounded-xl bg-gray-50 hover:bg-gray-100 text-gray-600 text-xs font-bold transition flex items-center justify-center gap-1.5">
            <Ico d={ICONS.eye} className="w-3.5 h-3.5" /> View
          </button>
          <button onClick={() => onEdit(admin)}
            className="flex-1 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-bold transition flex items-center justify-center gap-1.5">
            <Ico d={ICONS.edit} className="w-3.5 h-3.5" /> Edit
          </button>
          <button onClick={() => onToggle(admin)} disabled={toggling === admin._id}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 disabled:opacity-50
              ${admin.isActive ? "bg-red-50 hover:bg-red-100 text-red-600" : "bg-emerald-50 hover:bg-emerald-100 text-emerald-700"}`}>
            {toggling === admin._id ? "…" : admin.isActive ? "Deactivate" : "Activate"}
          </button>
          <button onClick={() => onDelete(admin)} disabled={deleting === admin._id}
            className="w-9 h-9 rounded-xl bg-gray-900 hover:bg-gray-700 text-white flex items-center justify-center transition disabled:opacity-50 shrink-0">
            <Ico d={ICONS.trash} className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function AdminManagement() {
  const [admins, setAdmins]         = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError]           = useState("");
  const [search, setSearch]         = useState("");
  const [filter, setFilter]         = useState("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editAdmin, setEditAdmin] = useState(null);

  const [drawerAdmin, setDrawerAdmin] = useState(null);
  const [drawerOpen, setDrawerOpen]   = useState(false);

  const [confirm, setConfirm]   = useState({ open: false, type: "", admin: null });
  const [toggling, setToggling] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const [toast, setToast] = useState({ msg: "", type: "success" });
  const showToast = (msg, type = "success") => setToast({ msg, type });

  // ── Fetch ──────────────────────────────────────────────────────────────────
  const fetchAdmins = useCallback(async (isRefresh = false) => {
    setError("");
    isRefresh ? setRefreshing(true) : setLoading(true);
    try {
      const res = await saAPI.getAdmins();
      setAdmins(res.data?.admins ?? res.data ?? []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load admins.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchAdmins(); }, [fetchAdmins]);

  // ── Filter + search ────────────────────────────────────────────────────────
  const filtered = admins.filter((a) => {
    const matchFilter =
      filter === "all" ||
      (filter === "active"   && a.isActive)  ||
      (filter === "inactive" && !a.isActive);
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      a.shopName?.toLowerCase().includes(q) ||
      a.name?.toLowerCase().includes(q)     ||
      a.email?.toLowerCase().includes(q)    ||
      a.city?.toLowerCase().includes(q);
    return matchFilter && matchSearch;
  });

  // ── Toggle ─────────────────────────────────────────────────────────────────
  const handleToggle = async (admin) => {
    setToggling(admin._id ?? admin.id);
    try {
      await saAPI.toggleAdminStatus(admin._id ?? admin.id);
      showToast(`${admin.shopName} ${admin.isActive ? "deactivated" : "activated"}.`);
      await fetchAdmins(true);
      if (drawerAdmin?._id === admin._id) {
        setDrawerAdmin((d) => ({ ...d, isActive: !d.isActive }));
      }
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to toggle status.", "error");
    } finally {
      setToggling(null);
      setConfirm({ open: false, type: "", admin: null });
    }
  };

  // ── Delete ─────────────────────────────────────────────────────────────────
  const handleDelete = async () => {
    const admin = confirm.admin;
    setDeleting(admin._id ?? admin.id);
    try {
      await saAPI.deleteAdmin(admin._id ?? admin.id);
      showToast(`${admin.shopName} deleted.`);
      if (drawerOpen && drawerAdmin?._id === admin._id) setDrawerOpen(false);
      await fetchAdmins(true);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to delete admin.", "error");
    } finally {
      setDeleting(null);
      setConfirm({ open: false, type: "", admin: null });
    }
  };

  // ── Stats ──────────────────────────────────────────────────────────────────
  const total    = admins.length;
  const active   = admins.filter((a) => a.isActive).length;
  const inactive = total - active;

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
          <p className="font-black text-gray-900 text-lg">Failed to load admins</p>
          <p className="text-sm text-gray-500 mt-1">{error}</p>
        </div>
        <button onClick={() => fetchAdmins()} className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-sm font-bold rounded-xl transition">
          Try Again
        </button>
      </div>
    );

  return (
    <div className="space-y-6 pb-12">

      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">Admin Management</h1>
          <p className="text-sm text-gray-500 mt-0.5">Create, manage and monitor all shop admins</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => fetchAdmins(true)}
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-sm font-semibold text-gray-700 shadow-sm transition disabled:opacity-50"
          >
            <Ico d={ICONS.refresh} className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
          <button
            onClick={() => { setEditAdmin(null); setModalOpen(true); }}
            className="flex items-center gap-2 px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-black shadow-sm transition"
          >
            <Ico d={ICONS.plus} className="w-4 h-4" />
            New Shop Admin
          </button>
        </div>
      </div>

      {/* ── Stats strip ── */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Total Shops", value: total,    color: "text-gray-900",    bg: "bg-gray-50 border-gray-200" },
          { label: "Active",      value: active,   color: "text-emerald-700", bg: "bg-emerald-50 border-emerald-200" },
          { label: "Inactive",    value: inactive, color: "text-red-600",     bg: "bg-red-50 border-red-200" },
        ].map(({ label, value, color, bg }) => (
          <div key={label} className={`rounded-2xl border ${bg} px-5 py-4 text-center`}>
            <p className={`text-3xl font-black ${color}`}>{value}</p>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">{label}</p>
          </div>
        ))}
      </div>

      {/* ── Search + filter ── */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
            <Ico d={ICONS.search} className="w-4 h-4" />
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by shop name, admin, email or city…"
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent transition placeholder-gray-300"
          />
        </div>
        <div className="flex gap-2">
          {["all", "active", "inactive"].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2.5 rounded-xl text-sm font-bold transition capitalize
                ${filter === f
                  ? "bg-amber-500 text-white shadow-sm"
                  : "bg-white border border-gray-200 text-gray-500 hover:border-amber-300"}`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* ── Grid ── */}
      {filtered.length === 0 ? (
        <div className="text-center py-16">
          <div className="w-16 h-16 rounded-3xl bg-gray-50 flex items-center justify-center mx-auto mb-4 text-gray-200 p-4">
            <Ico d={ICONS.shop} className="w-full h-full" />
          </div>
          <p className="font-bold text-gray-600">
            {search || filter !== "all" ? "No admins match your filters" : "No shop admins yet"}
          </p>
          <p className="text-sm text-gray-400 mt-1">
            {search || filter !== "all" ? "Try adjusting your search or filter" : "Click 'New Shop Admin' to get started"}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((admin) => (
            <AdminCard
              key={admin._id ?? admin.id}
              admin={admin}
              onView={(a) => { setDrawerAdmin(a); setDrawerOpen(true); }}
              onEdit={(a) => { setEditAdmin(a); setModalOpen(true); }}
              onToggle={(a) => setConfirm({ open: true, type: "toggle", admin: a })}
              onDelete={(a) => setConfirm({ open: true, type: "delete", admin: a })}
              toggling={toggling}
              deleting={deleting}
            />
          ))}
        </div>
      )}

      {/* ── Showing count ── */}
      {filtered.length > 0 && (
        <p className="text-xs text-gray-400 text-center">
          Showing {filtered.length} of {total} shop admin{total !== 1 ? "s" : ""}
        </p>
      )}

      {/* ── Modals & overlays ── */}
      <AdminModal
        open={modalOpen}
        admin={editAdmin}
        onClose={() => { setModalOpen(false); setEditAdmin(null); }}
        onSaved={() => fetchAdmins(true)}
        showToast={showToast}
      />

      <AdminDrawer
        open={drawerOpen}
        admin={drawerAdmin}
        onClose={() => setDrawerOpen(false)}
        onEdit={(a) => { setDrawerOpen(false); setEditAdmin(a); setModalOpen(true); }}
        onToggle={(a) => setConfirm({ open: true, type: "toggle", admin: a })}
        onDelete={(a) => setConfirm({ open: true, type: "delete", admin: a })}
        toggling={toggling === drawerAdmin?._id}
        deleting={deleting === drawerAdmin?._id}
      />

      <ConfirmDialog
        open={confirm.open}
        title={confirm.type === "delete" ? "Delete Shop Admin" : confirm.admin?.isActive ? "Deactivate Admin" : "Activate Admin"}
        message={
          confirm.type === "delete"
            ? `This will permanently delete "${confirm.admin?.shopName}" and all their data. This cannot be undone.`
            : confirm.admin?.isActive
            ? `"${confirm.admin?.shopName}" will lose access to the system immediately.`
            : `"${confirm.admin?.shopName}" will regain full access to the system.`
        }
        confirmLabel={confirm.type === "delete" ? "Delete Permanently" : confirm.admin?.isActive ? "Yes, Deactivate" : "Yes, Activate"}
        confirmClass={confirm.type === "delete" ? "bg-red-600 hover:bg-red-700" : confirm.admin?.isActive ? "bg-red-500 hover:bg-red-600" : "bg-emerald-600 hover:bg-emerald-700"}
        onConfirm={confirm.type === "delete" ? handleDelete : () => handleToggle(confirm.admin)}
        onCancel={() => setConfirm({ open: false, type: "", admin: null })}
        loading={confirm.type === "delete" ? !!deleting : !!toggling}
      />

      <Toast msg={toast.msg} type={toast.type} onClose={() => setToast({ msg: "", type: "success" })} />
    </div>
  );
}