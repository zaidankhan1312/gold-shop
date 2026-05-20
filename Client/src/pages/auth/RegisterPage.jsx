// pages/auth/RegisterPage.jsx
import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { registerCustomer } from '../../services/customerApi';

const CITIES = [
  'Karachi', 'Lahore', 'Islamabad', 'Rawalpindi', 'Faisalabad',
  'Multan', 'Peshawar', 'Quetta', 'Sialkot', 'Gujranwala',
  'Hyderabad', 'Bahawalpur', 'Sargodha', 'Abbottabad', 'Other',
];

// ── Toast ─────────────────────────────────────────────────
let _toastId = 0;

function Toast({ toasts, removeToast }) {
  return (
    <div className="fixed top-5 right-5 z-50 flex flex-col gap-2 pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-xl text-sm font-medium shadow-2xl"
          style={{
            background: t.type === 'error'
              ? 'linear-gradient(135deg, #1a0a0a, #120606)'
              : 'linear-gradient(135deg, #0a1a0a, #060c06)',
            border: t.type === 'error'
              ? '1px solid rgba(239,68,68,0.35)'
              : '1px solid rgba(74,222,128,0.35)',
            color: t.type === 'error' ? '#f87171' : '#4ade80',
            maxWidth: '340px',
            animation: 'toastIn 0.25s ease',
          }}
        >
          {/* Icon */}
          <span className="shrink-0 mt-0.5">
            {t.type === 'error' ? (
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
              </svg>
            ) : (
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            )}
          </span>
          <span className="flex-1 leading-snug">{t.message}</span>
          <button
            onClick={() => removeToast(t.id)}
            className="shrink-0 opacity-50 hover:opacity-100 transition-opacity mt-0.5"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      ))}
      <style>{`
        @keyframes toastIn {
          from { opacity: 0; transform: translateX(12px); }
          to   { opacity: 1; transform: translateX(0); }
        }
      `}</style>
    </div>
  );
}

function useToast() {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'error', duration = 4000) => {
    const id = ++_toastId;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), duration);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return { toasts, addToast, removeToast };
}

// ── Shared field components ───────────────────────────────
const Field = ({ label, error, children }) => (
  <div className="flex flex-col gap-1.5">
    <label className="text-xs font-semibold uppercase tracking-widest text-[#8a7040]">{label}</label>
    {children}
    {error && <p className="text-red-400 text-xs mt-0.5">{error}</p>}
  </div>
);

const inputClass =
  'w-full px-4 py-3 rounded-lg text-sm text-white placeholder-[#3d3220] outline-none transition-all duration-200 focus:ring-1 focus:ring-[#c9a84c]/50';
const inputStyle = {
  background: 'rgba(201,168,76,0.05)',
  border: '1px solid rgba(201,168,76,0.15)',
};
const inputFocusStyle = { borderColor: 'rgba(201,168,76,0.45)' };

export default function RegisterPage() {
  const navigate = useNavigate();
  const { toasts, addToast, removeToast } = useToast();

  const [form, setForm] = useState({
    name: '', email: '', password: '', confirmPassword: '',
    phoneNumber: '', whatsappNumber: '', address: '', city: '',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [sameAsPhone, setSameAsPhone] = useState(true);
  const [focused, setFocused] = useState('');

  // whatsappDigits: only the 10 digits after the fixed +92 prefix
  const [whatsappDigits, setWhatsappDigits] = useState('');

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: '' }));
  };

  // Phone: digits only, max 11 chars (e.g. 03001234567)
  const handlePhoneChange = (e) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 11);
    setForm((f) => ({ ...f, phoneNumber: digits }));
    setErrors((er) => ({ ...er, phoneNumber: '' }));
  };

  // WhatsApp: fixed +92 prefix shown in UI, store full number in form
  const handleWhatsappChange = (e) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
    setWhatsappDigits(digits);
    setForm((f) => ({ ...f, whatsappNumber: '+92' + digits }));
    setErrors((er) => ({ ...er, whatsappNumber: '' }));
  };

  const validate = () => {
    const e = {};
    const name = form.name.trim();
    if (!name) e.name = 'Name is required';
    else if (name.length < 2) e.name = 'Name must be at least 2 characters';
    else if (name.length > 100) e.name = 'Name must be 100 characters or fewer';

    if (!form.email.trim()) e.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) e.email = 'Enter a valid email address';

    if (!form.password) e.password = 'Password is required';
    else if (form.password.length < 8) e.password = 'Password must be at least 8 characters';

    if (!form.confirmPassword) e.confirmPassword = 'Please confirm your password';
    else if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match';

    const phone = form.phoneNumber;
    if (!phone) e.phoneNumber = 'Phone number is required';
    else if (!/^0[0-9]{10}$/.test(phone))
      e.phoneNumber = 'Must be 11 digits starting with 0 (e.g. 03001234567)';

    if (!sameAsPhone) {
      if (whatsappDigits.length === 0) e.whatsappNumber = 'WhatsApp number is required';
      else if (whatsappDigits.length < 10) e.whatsappNumber = `Enter ${10 - whatsappDigits.length} more digit${10 - whatsappDigits.length !== 1 ? 's' : ''}`;
      else if (!/^[0-9]{10}$/.test(whatsappDigits)) e.whatsappNumber = 'Digits only, no spaces or dashes';
    }

    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) {
      setErrors(errs);
      // Show first validation error as toast
      const firstError = Object.values(errs)[0];
      addToast(firstError, 'error');
      return;
    }
    setLoading(true);
    try {
      await registerCustomer({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        phoneNumber: form.phoneNumber,
        whatsappNumber: sameAsPhone
          ? form.phoneNumber
          : form.whatsappNumber,
        address: form.address.trim() || undefined,
        city: form.city || undefined,
      });
      setSuccess(true);
    } catch (err) {
      const data = err.response?.data;
      // Parse per-field errors from express-validator (422)
      if (data?.errors?.length) {
        const fieldErrs = {};
        data.errors.forEach(({ field, message }) => {
          const key = field === 'phoneNumber' ? 'phoneNumber'
            : field === 'email' ? 'email'
            : field === 'password' ? 'password'
            : field === 'name' ? 'name'
            : null;
          if (key) fieldErrs[key] = message;
        });
        if (Object.keys(fieldErrs).length) {
          setErrors(fieldErrs);
          addToast(Object.values(fieldErrs)[0], 'error');
          return;
        }
      }
      addToast(data?.message || 'Registration failed. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  // ── Success screen ────────────────────────────────────────
  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4"
        style={{ background: 'linear-gradient(160deg, #080503 0%, #0d0a05 50%, #080503 100%)' }}>
        <GoldNoise />
        <div className="relative z-10 text-center max-w-md">
          <div className="w-20 h-20 mx-auto mb-6 rounded-full flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, rgba(201,168,76,0.2), rgba(201,168,76,0.05))', border: '1px solid rgba(201,168,76,0.3)' }}>
            <svg className="w-9 h-9 text-[#c9a84c]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h2 className="text-3xl font-bold text-white mb-3" style={{ fontFamily: '"Playfair Display", serif' }}>
            Registration Successful!
          </h2>
          <p className="text-[#6b6040] leading-relaxed mb-8">
            Your account has been created and is ready to use. You can now log in and start browsing shops.
          </p>
          <button onClick={() => navigate('/login')}
            className="w-full py-3 rounded-lg font-semibold text-sm transition-all duration-200 hover:opacity-90 active:scale-95"
            style={{ background: 'linear-gradient(135deg, #c9a84c, #8b6914)', color: '#0a0804' }}>
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  // ── Form ──────────────────────────────────────────────────
  return (
    <div className="min-h-screen flex flex-col"
      style={{ background: 'linear-gradient(160deg, #080503 0%, #0d0a05 50%, #080503 100%)' }}>
      <GoldNoise />
      <Toast toasts={toasts} removeToast={removeToast} />
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;900&display=swap');`}</style>

      {/* Top bar */}
      <div className="relative z-10 flex items-center justify-between px-6 py-5">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #c9a84c, #8b6914)' }}>
            <span className="text-[#0a0804] font-black text-sm" style={{ fontFamily: '"Playfair Display", serif' }}>G</span>
          </div>
          <span className="text-[#c9a84c] font-semibold text-sm tracking-wide hidden sm:block">GOLDKING</span>
        </Link>
        <Link to="/login" className="text-[#6b6040] hover:text-[#c9a84c] text-sm transition-colors duration-200">
          Already registered? <span className="text-[#c9a84c] font-semibold">Sign in →</span>
        </Link>
      </div>

      {/* Form container */}
      <div className="relative z-10 flex-1 flex items-start justify-center px-4 pb-12 pt-4">
        <div className="w-full max-w-lg">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-3">
              <div className="h-px flex-1" style={{ background: 'linear-gradient(to right, transparent, rgba(201,168,76,0.4))' }} />
              <span className="text-[10px] uppercase tracking-[0.3em] text-[#6b6040] font-semibold">New Account</span>
              <div className="h-px flex-1" style={{ background: 'linear-gradient(to left, transparent, rgba(201,168,76,0.4))' }} />
            </div>
            <h1 className="text-3xl font-bold text-white text-center" style={{ fontFamily: '"Playfair Display", serif' }}>
              Create Your Account
            </h1>
            <p className="text-[#6b6040] text-sm text-center mt-2">
              Join to browse verified gold shops and place orders
            </p>
          </div>

          {/* Card */}
          <div className="rounded-2xl overflow-hidden"
            style={{
              background: 'linear-gradient(145deg, #0e0b06, #080603)',
              border: '1px solid rgba(201,168,76,0.15)',
              boxShadow: '0 24px 64px rgba(0,0,0,0.6)',
            }}>
            {/* Gold top line */}
            <div className="h-px" style={{ background: 'linear-gradient(to right, transparent, #c9a84c 30%, #c9a84c 70%, transparent)' }} />

            <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-5">

              {/* Section: Personal */}
              <SectionLabel>Personal Information</SectionLabel>

              <Field label="Full Name" error={errors.name}>
                <input value={form.name} onChange={set('name')} placeholder="e.g. Ahmed Khan"
                  className={inputClass} style={{ ...inputStyle, ...(focused === 'name' ? inputFocusStyle : {}) }}
                  onFocus={() => setFocused('name')} onBlur={() => setFocused('')} />
              </Field>

              <Field label="Email Address" error={errors.email}>
                <input type="email" value={form.email} onChange={set('email')} placeholder="you@example.com"
                  className={inputClass} style={{ ...inputStyle, ...(focused === 'email' ? inputFocusStyle : {}) }}
                  onFocus={() => setFocused('email')} onBlur={() => setFocused('')} />
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Password" error={errors.password}>
                  <input type="password" value={form.password} onChange={set('password')} placeholder="Min 8 characters"
                    className={inputClass} style={{ ...inputStyle, ...(focused === 'password' ? inputFocusStyle : {}) }}
                    onFocus={() => setFocused('password')} onBlur={() => setFocused('')} />
                  {form.password && !errors.password && form.password.length < 8 && (
                    <p className="text-yellow-500 text-[10px] mt-0.5">
                      {8 - form.password.length} more character{8 - form.password.length !== 1 ? 's' : ''} needed
                    </p>
                  )}
                </Field>
                <Field label="Confirm Password" error={errors.confirmPassword}>
                  <input type="password" value={form.confirmPassword} onChange={set('confirmPassword')} placeholder="Repeat password"
                    className={inputClass} style={{ ...inputStyle, ...(focused === 'confirmPassword' ? inputFocusStyle : {}) }}
                    onFocus={() => setFocused('confirmPassword')} onBlur={() => setFocused('')} />
                  {form.confirmPassword && !errors.confirmPassword && form.password === form.confirmPassword && (
                    <p className="text-emerald-400 text-[10px] mt-0.5">✓ Passwords match</p>
                  )}
                </Field>
              </div>

              {/* Divider */}
              <div className="pt-1 pb-1">
                <SectionLabel>Contact Details</SectionLabel>
              </div>

              <Field label="Phone Number" error={errors.phoneNumber}>
                <input
                  type="tel"
                  inputMode="numeric"
                  value={form.phoneNumber}
                  onChange={handlePhoneChange}
                  placeholder="03001234567"
                  maxLength={11}
                  className={inputClass}
                  style={{ ...inputStyle, ...(focused === 'phoneNumber' ? inputFocusStyle : {}) }}
                  onFocus={() => setFocused('phoneNumber')}
                  onBlur={() => setFocused('')}
                />
                <p className="text-[#3d3220] text-[10px]">
                  Digits only · starts with 0 · max 11 digits (e.g. 03001234567)
                </p>
              </Field>

              {/* Same as phone toggle */}
              <label className="flex items-center gap-2.5 cursor-pointer group w-fit">
                <div onClick={() => {
                    setSameAsPhone(s => {
                      if (!s) { setWhatsappDigits(''); setForm(f => ({ ...f, whatsappNumber: '' })); }
                      return !s;
                    });
                  }}
                  className="w-9 h-5 rounded-full relative transition-all duration-200 shrink-0"
                  style={{ background: sameAsPhone ? 'linear-gradient(135deg, #c9a84c, #8b6914)' : 'rgba(201,168,76,0.1)', border: '1px solid rgba(201,168,76,0.3)' }}>
                  <div className="absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all duration-200"
                    style={{ left: sameAsPhone ? '18px' : '2px' }} />
                </div>
                <span className="text-xs text-[#6b6040] group-hover:text-[#8a7040] transition-colors">
                  WhatsApp same as phone number
                </span>
              </label>

              {!sameAsPhone && (
                <Field label="WhatsApp Number" error={errors.whatsappNumber}>
                  <div
                    className="flex rounded-lg overflow-hidden"
                    style={{ border: `1px solid ${focused === 'whatsappNumber' ? 'rgba(201,168,76,0.45)' : 'rgba(201,168,76,0.15)'}`, transition: 'border-color 0.2s' }}
                  >
                    <span
                      className="flex items-center px-3 text-sm font-semibold shrink-0 select-none"
                      style={{ background: 'rgba(201,168,76,0.1)', color: '#c9a84c', borderRight: '1px solid rgba(201,168,76,0.15)' }}
                    >
                      +92
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      value={whatsappDigits}
                      onChange={handleWhatsappChange}
                      placeholder="3001234567"
                      maxLength={10}
                      className="flex-1 px-3 py-3 text-sm text-white placeholder-[#3d3220] outline-none bg-transparent"
                      onFocus={() => setFocused('whatsappNumber')}
                      onBlur={() => setFocused('')}
                    />
                    <span className="flex items-center pr-3 text-[10px] shrink-0" style={{ color: whatsappDigits.length === 10 ? '#4ade80' : '#3d3220' }}>
                      {whatsappDigits.length}/10
                    </span>
                  </div>
                  <p className="text-[#3d3220] text-[10px]">Enter 10 digits after +92 (e.g. 3001234567)</p>
                </Field>
              )}

              {/* Divider */}
              <div className="pt-1 pb-1">
                <SectionLabel>Location <span className="text-[#3d3220] normal-case font-normal tracking-normal">(optional)</span></SectionLabel>
              </div>

              <Field label="City" error={errors.city}>
                <select value={form.city} onChange={set('city')}
                  className={inputClass}
                  style={{ ...inputStyle, ...(focused === 'city' ? inputFocusStyle : {}), appearance: 'none', backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%236b6040'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'/%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center', backgroundSize: '16px', paddingRight: '36px' }}
                  onFocus={() => setFocused('city')} onBlur={() => setFocused('')}>
                  <option value="" style={{ background: '#0e0b06' }}>Select your city</option>
                  {CITIES.map(c => <option key={c} value={c} style={{ background: '#0e0b06' }}>{c}</option>)}
                </select>
              </Field>

              <Field label="Address" error={errors.address}>
                <input value={form.address} onChange={set('address')} placeholder="Street address (optional)"
                  className={inputClass} style={{ ...inputStyle, ...(focused === 'address' ? inputFocusStyle : {}) }}
                  onFocus={() => setFocused('address')} onBlur={() => setFocused('')} />
              </Field>

              {/* Submit */}
              <div className="pt-2">
                <button type="submit" disabled={loading}
                  className="w-full py-3.5 rounded-lg font-semibold text-sm transition-all duration-200 hover:opacity-90 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  style={{ background: 'linear-gradient(135deg, #c9a84c, #8b6914)', color: '#0a0804' }}>
                  {loading ? (
                    <>
                      <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Submitting...
                    </>
                  ) : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

const SectionLabel = ({ children }) => (
  <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#6b6040]">{children}</p>
);

const GoldNoise = () => (
  <div className="fixed inset-0 pointer-events-none z-0 opacity-[0.015]"
    style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")` }} />
);