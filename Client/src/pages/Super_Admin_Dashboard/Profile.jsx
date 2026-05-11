import { useState, useEffect } from "react";
import { useAuth } from "../../contexts/AuthContext";
import * as saAPI from "../../services/superAdminApi";
import api from "../../services/api";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const initials = (name) =>
  name
    ? name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2)
    : "SA";

// ─── Icons ────────────────────────────────────────────────────────────────────

const Ico = ({ d, className = "w-5 h-5" }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}>
    <path strokeLinecap="round" strokeLinejoin="round" d={d} />
  </svg>
);

const ICONS = {
  user:     "M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z",
  mail:     "M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z",
  lock:     "M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z",
  address:  "M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z M15 11a3 3 0 11-6 0 3 3 0 016 0z",
  eye:      "M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z",
  eyeOff:   "M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21",
  check:    "M5 13l4 4L19 7",
  alert:    "M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z",
  edit:     "M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z",
  shield:   "M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z",
  key:      "M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z",
  close:    "M6 18L18 6M6 6l12 12",
  sparkle:  "M5 3l1.5 4.5L11 9.5l-4.5 1.5L5 16l-1.5-5L-1 9.5l4.5-1.5L5 3z",
  crown:    "M5 3l2 5h10l2-5-4 3-3-5-3 5-4-3z M3 10h18v2H3z M5 14h14l-1 6H6l-1-6z",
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
    <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl text-sm font-semibold max-w-xs transition-all
      ${type === "error" ? "bg-red-600 text-white" : "bg-emerald-600 text-white"}`}>
      <Ico d={type === "error" ? ICONS.alert : ICONS.check} className="w-4 h-4 shrink-0" />
      <span className="flex-1">{msg}</span>
      <button onClick={onClose} className="opacity-70 hover:opacity-100 text-lg leading-none">×</button>
    </div>
  );
}

// ─── Input field ──────────────────────────────────────────────────────────────

function Field({ label, icon, error, children, hint }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-black uppercase tracking-widest text-gray-500">{label}</label>
      <div className={`relative flex items-center rounded-2xl border-2 bg-white transition-all duration-200
        ${error ? "border-red-400 bg-red-50/30" : "border-gray-200 focus-within:border-amber-400 focus-within:shadow-[0_0_0_3px_rgba(245,158,11,0.1)]"}`}>
        {icon && (
          <span className="absolute left-4 text-gray-400 pointer-events-none">
            <Ico d={icon} className="w-4 h-4" />
          </span>
        )}
        <div className={`w-full ${icon ? "pl-11" : ""}`}>{children}</div>
      </div>
      {error && (
        <p className="text-xs text-red-500 flex items-center gap-1.5">
          <Ico d={ICONS.alert} className="w-3 h-3" />{error}
        </p>
      )}
      {hint && !error && (
        <p className="text-xs text-gray-400">{hint}</p>
      )}
    </div>
  );
}

function TextInput({ label, icon, error, hint, ...props }) {
  return (
    <Field label={label} icon={icon} error={error} hint={hint}>
      <input
        {...props}
        className="w-full py-3 pr-4 bg-transparent text-sm font-semibold text-gray-900 focus:outline-none placeholder-gray-300 rounded-2xl"
      />
    </Field>
  );
}

function PasswordInput({ label, error, hint, ...props }) {
  const [show, setShow] = useState(false);
  return (
    <Field label={label} icon={ICONS.lock} error={error} hint={hint}>
      <input
        {...props}
        type={show ? "text" : "password"}
        className="w-full py-3 pr-12 bg-transparent text-sm font-semibold text-gray-900 focus:outline-none placeholder-gray-300 rounded-2xl"
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute right-4 text-gray-400 hover:text-gray-600 transition"
        tabIndex={-1}
      >
        <Ico d={show ? ICONS.eyeOff : ICONS.eye} className="w-4 h-4" />
      </button>
    </Field>
  );
}

// ─── Section card ─────────────────────────────────────────────────────────────

function SectionCard({ icon, iconBg, iconColor, title, subtitle, children }) {
  return (
    <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="px-6 py-5 border-b border-gray-50 flex items-center gap-4">
        <div className={`w-10 h-10 rounded-2xl ${iconBg} flex items-center justify-center shrink-0`}>
          <Ico d={icon} className={`w-5 h-5 ${iconColor}`} />
        </div>
        <div>
          <h2 className="text-sm font-black text-gray-900 tracking-tight">{title}</h2>
          <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>
        </div>
      </div>
      <div className="p-6">{children}</div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function Profile() {
  const { user, setUser } = useAuth();

  const [toast, setToast] = useState({ msg: "", type: "success" });
  const showToast = (msg, type = "success") => setToast({ msg, type });

  // ── Profile form ───────────────────────────────────────────────────────────
  const [profileForm, setProfileForm] = useState({ name: "", address: "" });
  const [profileErrors, setProfileErrors] = useState({});
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState(false);

  // Seed from auth context once available
  useEffect(() => {
    if (user) {
      setProfileForm({
        name:    user.name    ?? "",
        address: user.address ?? "",
      });
    }
  }, [user]);

  const validateProfile = () => {
    const errs = {};
    if (!profileForm.name.trim()) errs.name = "Name is required";
    else if (profileForm.name.trim().length < 2) errs.name = "Name must be at least 2 characters";
    setProfileErrors(errs);
    return !Object.keys(errs).length;
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    if (!validateProfile()) return;
    setProfileSaving(true);
    setProfileSuccess(false);
    try {
      const res = await saAPI.updateSAProfile({
        name:    profileForm.name.trim(),
        address: profileForm.address.trim() || undefined,
      });
      const updated = res.data?.user ?? res.data;
      // Update auth context so header reflects new name immediately
      if (setUser && updated) setUser((prev) => ({ ...prev, ...updated }));
      setProfileSuccess(true);
      showToast("Profile updated successfully.");
      setTimeout(() => setProfileSuccess(false), 3000);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to update profile.", "error");
    } finally {
      setProfileSaving(false);
    }
  };

  // ── Password form ──────────────────────────────────────────────────────────
  const [pwForm, setPwForm] = useState({
    currentPassword: "",
    newPassword:     "",
    confirmPassword: "",
  });
  const [pwErrors,  setPwErrors]  = useState({});
  const [pwSaving,  setPwSaving]  = useState(false);
  const [pwSuccess, setPwSuccess] = useState(false);

  const validatePw = () => {
    const errs = {};
    if (!pwForm.currentPassword) errs.currentPassword = "Current password is required";
    if (!pwForm.newPassword)     errs.newPassword     = "New password is required";
    else if (pwForm.newPassword.length < 8) errs.newPassword = "Minimum 8 characters";
    if (!pwForm.confirmPassword) errs.confirmPassword = "Please confirm your new password";
    else if (pwForm.newPassword !== pwForm.confirmPassword) errs.confirmPassword = "Passwords do not match";
    if (pwForm.currentPassword && pwForm.newPassword && pwForm.currentPassword === pwForm.newPassword)
      errs.newPassword = "New password must be different from current password";
    setPwErrors(errs);
    return !Object.keys(errs).length;
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    if (!validatePw()) return;
    setPwSaving(true);
    setPwSuccess(false);
    try {
      // Uses the existing PUT /api/auth/change-password endpoint
      await api.put("/auth/change-password", {
        currentPassword: pwForm.currentPassword,
        newPassword:     pwForm.newPassword,
      });
      setPwSuccess(true);
      setPwForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setPwErrors({});
      showToast("Password changed successfully.");
      setTimeout(() => setPwSuccess(false), 3000);
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to change password.";
      // Surface specific backend errors to the right field
      if (msg.toLowerCase().includes("current")) {
        setPwErrors({ currentPassword: "Current password is incorrect" });
      } else {
        showToast(msg, "error");
      }
    } finally {
      setPwSaving(false);
    }
  };

  const setP = (k) => (e) => {
    setPwForm((f) => ({ ...f, [k]: e.target.value }));
    if (pwErrors[k]) setPwErrors((er) => ({ ...er, [k]: "" }));
  };

  // ── Password strength ──────────────────────────────────────────────────────
  const pwStrength = (() => {
    const p = pwForm.newPassword;
    if (!p) return { score: 0, label: "", color: "" };
    let score = 0;
    if (p.length >= 8)  score++;
    if (p.length >= 12) score++;
    if (/[A-Z]/.test(p)) score++;
    if (/[0-9]/.test(p)) score++;
    if (/[^A-Za-z0-9]/.test(p)) score++;
    if (score <= 1) return { score, label: "Weak",   color: "bg-red-400"    };
    if (score <= 2) return { score, label: "Fair",   color: "bg-yellow-400" };
    if (score <= 3) return { score, label: "Good",   color: "bg-blue-400"   };
    return              { score, label: "Strong", color: "bg-emerald-500" };
  })();

  return (
    <div className="min-h-screen bg-gray-50/60 pb-16">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-6 space-y-6">

        {/* ── Hero card ── */}
        <div className="relative bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
          {/* Decorative top stripe */}
          <div className="h-2 w-full bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500" />

          {/* Subtle grid pattern */}
          <div
            className="absolute inset-0 opacity-[0.025] pointer-events-none"
            style={{
              backgroundImage: "radial-gradient(circle, #92400e 1px, transparent 1px)",
              backgroundSize: "28px 28px",
            }}
          />

          <div className="relative px-6 py-8 flex flex-col sm:flex-row items-center sm:items-start gap-6">
            {/* Avatar */}
            <div className="relative shrink-0">
              <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-amber-400 to-yellow-500 flex items-center justify-center shadow-lg shadow-amber-200">
                <span className="text-white font-black text-3xl tracking-tight">
                  {initials(user?.name)}
                </span>
              </div>
              {/* Crown badge */}
              <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-xl bg-amber-500 border-2 border-white flex items-center justify-center shadow-sm">
                <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm2 3a1 1 0 000 2h10a1 1 0 000-2H7z"/>
                </svg>
              </div>
            </div>

            {/* Info */}
            <div className="flex-1 text-center sm:text-left">
              <div className="flex items-center justify-center sm:justify-start gap-2 mb-1">
                <h1 className="text-2xl font-black text-gray-900 tracking-tight">
                  {user?.name ?? "Super Admin"}
                </h1>
              </div>
              <p className="text-sm text-gray-500">{user?.email}</p>
              <div className="flex items-center justify-center sm:justify-start gap-2 mt-3">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 text-xs font-black">
                  <Ico d={ICONS.shield} className="w-3.5 h-3.5" />
                  Super Admin
                </span>
                {user?.address && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-50 border border-gray-200 text-gray-600 text-xs font-semibold">
                    <Ico d={ICONS.address} className="w-3.5 h-3.5" />
                    {user.address}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ── Update profile ── */}
        <SectionCard
          icon={ICONS.user}
          iconBg="bg-amber-50 border border-amber-100"
          iconColor="text-amber-600"
          title="Profile Information"
          subtitle="Update your display name and address"
        >
          <form onSubmit={handleProfileSave} className="space-y-5">
            {/* Name */}
            <TextInput
              label="Full Name"
              icon={ICONS.user}
              value={profileForm.name}
              onChange={(e) => {
                setProfileForm((f) => ({ ...f, name: e.target.value }));
                if (profileErrors.name) setProfileErrors((er) => ({ ...er, name: "" }));
              }}
              placeholder="Your full name"
              error={profileErrors.name}
              required
            />

            {/* Email — read-only */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-black uppercase tracking-widest text-gray-500">Email Address</label>
              <div className="relative flex items-center rounded-2xl border-2 border-gray-100 bg-gray-50">
                <span className="absolute left-4 text-gray-300 pointer-events-none">
                  <Ico d={ICONS.mail} className="w-4 h-4" />
                </span>
                <input
                  type="email"
                  value={user?.email ?? ""}
                  disabled
                  className="w-full pl-11 pr-4 py-3 bg-transparent text-sm font-semibold text-gray-400 cursor-not-allowed rounded-2xl focus:outline-none"
                />
                <span className="absolute right-4 text-xs text-gray-300 font-bold">Read only</span>
              </div>
              <p className="text-xs text-gray-400">Email cannot be changed from this panel.</p>
            </div>

            {/* Address */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-black uppercase tracking-widest text-gray-500">
                Address <span className="text-gray-300 font-medium normal-case tracking-normal">(optional)</span>
              </label>
              <div className={`relative flex items-start rounded-2xl border-2 bg-white transition-all duration-200
                border-gray-200 focus-within:border-amber-400 focus-within:shadow-[0_0_0_3px_rgba(245,158,11,0.1)]`}>
                <span className="absolute left-4 top-3.5 text-gray-400 pointer-events-none">
                  <Ico d={ICONS.address} className="w-4 h-4" />
                </span>
                <textarea
                  value={profileForm.address}
                  onChange={(e) => setProfileForm((f) => ({ ...f, address: e.target.value }))}
                  placeholder="Your address (city, country…)"
                  rows={2}
                  className="w-full pl-11 pr-4 py-3 bg-transparent text-sm font-semibold text-gray-900 focus:outline-none placeholder-gray-300 rounded-2xl resize-none"
                />
              </div>
            </div>

            {/* Submit */}
            <div className="flex items-center gap-3 pt-1">
              <button
                type="submit"
                disabled={profileSaving}
                className="flex items-center gap-2 px-7 py-3 bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white font-black text-sm rounded-2xl shadow-sm shadow-amber-200 transition-all duration-200 hover:shadow-md hover:shadow-amber-200 hover:-translate-y-0.5"
              >
                {profileSaving ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    Saving…
                  </>
                ) : profileSuccess ? (
                  <>
                    <Ico d={ICONS.check} className="w-4 h-4" />
                    Saved!
                  </>
                ) : (
                  <>
                    <Ico d={ICONS.edit} className="w-4 h-4" />
                    Save Changes
                  </>
                )}
              </button>
              {profileSuccess && (
                <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
                  <Ico d={ICONS.check} className="w-3.5 h-3.5" /> Profile updated
                </span>
              )}
            </div>
          </form>
        </SectionCard>

        {/* ── Change password ── */}
        <SectionCard
          icon={ICONS.key}
          iconBg="bg-slate-50 border border-slate-200"
          iconColor="text-slate-600"
          title="Change Password"
          subtitle="Use a strong password you don't use elsewhere"
        >
          <form onSubmit={handlePasswordSave} className="space-y-5">
            {/* Current password */}
            <PasswordInput
              label="Current Password"
              value={pwForm.currentPassword}
              onChange={setP("currentPassword")}
              placeholder="Enter your current password"
              error={pwErrors.currentPassword}
              autoComplete="current-password"
            />

            {/* New password */}
            <div className="space-y-2">
              <PasswordInput
                label="New Password"
                value={pwForm.newPassword}
                onChange={setP("newPassword")}
                placeholder="Min 8 characters"
                error={pwErrors.newPassword}
                autoComplete="new-password"
                hint="Use uppercase, numbers, and symbols for a stronger password."
              />
              {/* Strength meter */}
              {pwForm.newPassword && (
                <div className="space-y-1.5">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        className={`flex-1 h-1.5 rounded-full transition-all duration-300
                          ${pwStrength.score >= i ? pwStrength.color : "bg-gray-100"}`}
                      />
                    ))}
                  </div>
                  {pwStrength.label && (
                    <p className={`text-xs font-bold
                      ${pwStrength.score <= 1 ? "text-red-500" :
                        pwStrength.score <= 2 ? "text-yellow-600" :
                        pwStrength.score <= 3 ? "text-blue-600" : "text-emerald-600"}`}>
                      {pwStrength.label} password
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Confirm password */}
            <PasswordInput
              label="Confirm New Password"
              value={pwForm.confirmPassword}
              onChange={setP("confirmPassword")}
              placeholder="Re-enter new password"
              error={pwErrors.confirmPassword}
              autoComplete="new-password"
            />

            {/* Requirements hint */}
            <div className="bg-slate-50 border border-slate-100 rounded-2xl px-4 py-3 space-y-1.5">
              <p className="text-xs font-black text-slate-600 mb-2">Password requirements</p>
              {[
                { label: "At least 8 characters",        met: pwForm.newPassword.length >= 8      },
                { label: "Contains a number",             met: /[0-9]/.test(pwForm.newPassword)    },
                { label: "Contains an uppercase letter",  met: /[A-Z]/.test(pwForm.newPassword)    },
                { label: "Matches confirmation",          met: pwForm.newPassword.length > 0 && pwForm.newPassword === pwForm.confirmPassword },
              ].map(({ label, met }) => (
                <div key={label} className="flex items-center gap-2">
                  <div className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 transition-all
                    ${met ? "bg-emerald-500" : "bg-gray-200"}`}>
                    {met && <Ico d={ICONS.check} className="w-2.5 h-2.5 text-white" />}
                  </div>
                  <span className={`text-xs font-medium transition-colors ${met ? "text-emerald-600" : "text-gray-400"}`}>
                    {label}
                  </span>
                </div>
              ))}
            </div>

            {/* Submit */}
            <div className="flex items-center gap-3 pt-1">
              <button
                type="submit"
                disabled={pwSaving}
                className="flex items-center gap-2 px-7 py-3 bg-slate-800 hover:bg-slate-900 disabled:opacity-60 text-white font-black text-sm rounded-2xl shadow-sm transition-all duration-200 hover:shadow-md hover:-translate-y-0.5"
              >
                {pwSaving ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    Changing…
                  </>
                ) : pwSuccess ? (
                  <>
                    <Ico d={ICONS.check} className="w-4 h-4" />
                    Changed!
                  </>
                ) : (
                  <>
                    <Ico d={ICONS.lock} className="w-4 h-4" />
                    Change Password
                  </>
                )}
              </button>
              {pwSuccess && (
                <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
                  <Ico d={ICONS.check} className="w-3.5 h-3.5" /> Password changed
                </span>
              )}
            </div>
          </form>
        </SectionCard>

        {/* ── Account info (read only) ── */}
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-gray-400 mb-4">Account Info</p>
          <div className="space-y-0">
            {[
              { label: "Role",       value: "Super Administrator",  color: "text-amber-600"   },
              { label: "Email",      value: user?.email ?? "—",     color: "text-gray-900"    },
              { label: "Account ID", value: user?.id ?? user?._id ?? "—", color: "text-gray-400 font-mono text-xs" },
            ].map(({ label, value, color }, i, arr) => (
              <div key={label} className={`flex items-center justify-between py-3 ${i < arr.length - 1 ? "border-b border-gray-50" : ""}`}>
                <span className="text-xs text-gray-400 font-semibold">{label}</span>
                <span className={`text-sm font-bold ${color}`}>{value}</span>
              </div>
            ))}
          </div>
        </div>

      </div>

      <Toast msg={toast.msg} type={toast.type} onClose={() => setToast({ msg: "", type: "success" })} />
    </div>
  );
}