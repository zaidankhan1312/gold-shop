import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { publicAPI } from '../../services/publicApi';
import { placeOrder, getProfile } from '../../services/customerApi';
import Navbar from '../../components/HomePage/Navbar';
import Footer from '../../components/HomePage/Footer';

// ── Icons ─────────────────────────────────────────────────
const Icon = ({ d, size = 20, stroke = 1.5, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round"
    className={className}>
    <path d={d} />
  </svg>
);
const icons = {
  user:     'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
  phone:    'M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.15 12a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.06 1h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.09 8.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z',
  mail:     'M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2zM22 6l-10 7L2 6',
  map:      'M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0zM12 10m-3 0a3 3 0 1 0 6 0 3 3 0 0 0-6 0',
  home:     'M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM9 22V12h6v10',
  scale:    'M12 3v18M8 7l-4 5h16l-4-5M5 20h14',
  shield:   'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
  check:    'M20 6L9 17l-5-5',
  arrow:    'M19 12H5M12 19l-7-7 7-7',
  cart:     'M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4zM3 6h18M16 10a4 4 0 0 1-8 0',
  dollar:   'M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6',
  info:     'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 8h.01M11 12h1v4h1',
  whatsapp: 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z',
  send:     'M22 2L11 13M22 2L15 22l-4-9-9-4 19-7z',
  star:     'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z',
};

// ── Constants ─────────────────────────────────────────────
const METALS = [
  { value: 'gold', label: 'Gold', emoji: '🪙', desc: 'Precious metal' },
  { value: 'silver', label: 'Silver', emoji: '🥈', desc: 'Precious metal' },
  { value: 'currency', label: 'Currency', emoji: '💱', desc: 'Foreign exchange' },
];
const CURRENCIES = [
  { value: 'USD', label: 'US Dollar', flag: '🇺🇸', symbol: '$' },
  { value: 'SAR', label: 'Saudi Riyal', flag: '🇸🇦', symbol: '﷼' },
  { value: 'AED', label: 'UAE Dirham', flag: '🇦🇪', symbol: 'د.إ' },
  { value: 'EUR', label: 'Euro', flag: '🇪🇺', symbol: '€' },
  { value: 'GBP', label: 'British Pound', flag: '🇬🇧', symbol: '£' },
];
const UNITS = [
  { value: 'tola', label: 'Tola', sub: '11.66g' },
  { value: 'gram', label: 'Gram', sub: '0.086 tola' },
];
const PAYMENT_METHODS = [
  { value: 'cash', label: 'Cash', emoji: '💵', desc: 'In person' },
  { value: 'bank', label: 'Bank Transfer', emoji: '🏦', desc: 'Wire transfer' },
  { value: 'online', label: 'Online', emoji: '📱', desc: 'Digital payment' },
];

// ── Design Tokens ─────────────────────────────────────────
const T = {
  bg:       '#09080A',
  bgCard:   '#111014',
  bgInput:  '#0D0C10',
  border:   'rgba(180,148,72,0.12)',
  borderHover: 'rgba(180,148,72,0.28)',
  gold:     '#C9A84C',
  goldDim:  '#8B6428',
  goldGlow: 'rgba(201,168,76,0.18)',
  teal:     '#5BA89A',
  tealDim:  '#37685F',
  tealGlow: 'rgba(91,168,154,0.18)',
  text:     '#EDE6D6',
  textMid:  '#9A8C72',
  textDim:  '#5A5040',
  danger:   '#E05A4E',
};

// ── Micro-components ──────────────────────────────────────
const Label = ({ children }) => (
  <p style={{
    fontSize: 10, fontWeight: 700, letterSpacing: '0.12em',
    textTransform: 'uppercase', color: T.textDim, marginBottom: 10,
  }}>{children}</p>
);

const InputField = ({ icon, ...props }) => (
  <div style={{ position: 'relative' }}>
    {icon && (
      <span style={{
        position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)',
        color: T.textDim, display: 'flex', pointerEvents: 'none',
      }}>
        <Icon d={icons[icon]} size={16} />
      </span>
    )}
    <input
      style={{
        width: '100%', boxSizing: 'border-box',
        paddingLeft: icon ? 42 : 16, paddingRight: 16, paddingTop: 13, paddingBottom: 13,
        background: T.bgInput, border: `1px solid ${T.border}`,
        borderRadius: 12, color: T.text, fontSize: 14, outline: 'none',
        transition: 'border-color 0.2s, box-shadow 0.2s',
        fontFamily: 'inherit',
      }}
      onFocus={e => {
        e.target.style.borderColor = T.borderHover;
        e.target.style.boxShadow = `0 0 0 3px ${T.goldGlow}`;
      }}
      onBlur={e => {
        e.target.style.borderColor = T.border;
        e.target.style.boxShadow = 'none';
      }}
      {...props}
    />
  </div>
);

const Card = ({ children, style = {} }) => (
  <div style={{
    background: T.bgCard, borderRadius: 20,
    border: `1px solid ${T.border}`,
    padding: '24px 28px',
    ...style,
  }}>
    {children}
  </div>
);

const SectionHeader = ({ iconKey, title, badge }) => (
  <div style={{
    display: 'flex', alignItems: 'center', gap: 10,
    borderBottom: `1px solid ${T.border}`, paddingBottom: 16, marginBottom: 24,
  }}>
    <span style={{ color: T.gold, display: 'flex' }}>
      <Icon d={icons[iconKey]} size={18} />
    </span>
    <span style={{
      fontSize: 11, fontWeight: 700, letterSpacing: '0.1em',
      textTransform: 'uppercase', color: T.textMid,
    }}>{title}</span>
    {badge && (
      <span style={{
        marginLeft: 'auto', fontSize: 10, fontWeight: 700,
        letterSpacing: '0.1em', textTransform: 'uppercase',
        padding: '4px 10px', borderRadius: 8,
        background: badge.bg, color: badge.color,
      }}>{badge.label}</span>
    )}
  </div>
);

// Compact horizontal chip — emoji/icon + label in a row
const Chip = ({ selected, onClick, accent = T.gold, left, label, sub, right, style = {} }) => (
  <button type="button" onClick={onClick} style={{
    display: 'flex', alignItems: 'center', gap: 9,
    padding: '9px 14px', borderRadius: 10, cursor: 'pointer',
    background: selected ? `${accent}12` : T.bgInput,
    border: `1px solid ${selected ? `${accent}45` : T.border}`,
    outline: 'none', transition: 'all 0.15s',
    boxShadow: selected ? `0 2px 12px ${accent}14` : 'none',
    ...style,
  }}
  onMouseEnter={e => { if (!selected) { e.currentTarget.style.borderColor = T.borderHover; e.currentTarget.style.background = 'rgba(255,255,255,0.03)'; } }}
  onMouseLeave={e => { if (!selected) { e.currentTarget.style.borderColor = T.border; e.currentTarget.style.background = T.bgInput; } }}>
    {left && <span style={{ fontSize: 17, lineHeight: 1, flexShrink: 0 }}>{left}</span>}
    <span style={{ flex: 1, textAlign: 'left' }}>
      <span style={{ display: 'block', fontSize: 13, fontWeight: 600, color: selected ? T.text : T.textMid, lineHeight: 1.2 }}>{label}</span>
      {sub && <span style={{ display: 'block', fontSize: 10, color: T.textDim, marginTop: 2 }}>{sub}</span>}
    </span>
    {right && <span style={{ fontSize: 11, fontFamily: 'monospace', fontWeight: 600, color: accent, flexShrink: 0 }}>{right}</span>}
    {selected && (
      <span style={{
        width: 16, height: 16, borderRadius: '50%', flexShrink: 0,
        background: `${accent}22`, border: `1px solid ${accent}60`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke={accent} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 6L9 17l-5-5" />
        </svg>
      </span>
    )}
  </button>
);

// ── Toast Container ───────────────────────────────────────
const ToastContainer = ({ toasts }) => (
  <div style={{
    position: 'fixed', top: 24, right: 24, zIndex: 9999,
    display: 'flex', flexDirection: 'column', gap: 10,
    pointerEvents: 'none',
  }}>
    {toasts.map(t => (
      <div key={t.id} style={{
        padding: '12px 18px', borderRadius: 12, minWidth: 260, maxWidth: 360,
        background: t.type === 'error'
          ? 'rgba(224,90,78,0.97)'
          : t.type === 'success'
          ? 'rgba(91,168,154,0.97)'
          : 'rgba(201,168,76,0.97)',
        color: '#fff', fontSize: 13, fontWeight: 500, lineHeight: 1.5,
        boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
        border: '1px solid rgba(255,255,255,0.15)',
        animation: 'fadeUp 0.3s ease both',
        display: 'flex', alignItems: 'center', gap: 10,
        backdropFilter: 'blur(8px)',
        pointerEvents: 'auto',
      }}>
        <span style={{ fontSize: 16 }}>
          {t.type === 'error' ? '⚠️' : t.type === 'success' ? '✅' : 'ℹ️'}
        </span>
        {t.message}
      </div>
    ))}
  </div>
);

// ── Spinner ───────────────────────────────────────────────
const Spinner = ({ color = T.gold }) => (
  <div style={{
    width: 40, height: 40, borderRadius: '50%',
    border: `2px solid ${color}20`,
    borderTopColor: color,
    animation: 'spin 0.8s linear infinite',
  }} />
);

// ── Main Component ────────────────────────────────────────
export default function PlaceOrderPage() {
  const { id: shopId } = useParams();
  const [searchParams] = useSearchParams();
  const orderType = searchParams.get('type') || 'buy';
  const navigate = useNavigate();
  const { user } = useAuth();

  const [shop, setShop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [mounted, setMounted] = useState(false);

  // ── Toast ─────────────────────────────────────────────────
const [toasts, setToasts] = useState([]);
const toastId = useRef(0);

const showToast = (message, type = 'error') => {
  const id = ++toastId.current;
  setToasts(prev => [...prev, { id, message, type }]);
  setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3500);
};

  // Customer fields
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerWhatsapp, setCustomerWhatsapp] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [customerCity, setCustomerCity] = useState('');

  // Order fields
  const [metalType, setMetalType] = useState('gold');
  const [carat, setCarat] = useState('24k');
  const [currencyType, setCurrencyType] = useState('USD');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('tola');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [notes, setNotes] = useState('');
  const [phoneError, setPhoneError] = useState('');
const [whatsappError, setWhatsappError] = useState('');
  const [calculatedPrice, setCalculatedPrice] = useState(null);
  const [quantityError, setQuantityError] = useState('');

  const isBuy = orderType === 'buy';
  const accent = isBuy ? T.teal : T.gold;
  const accentGlow = isBuy ? T.tealGlow : T.goldGlow;
  const isCurrency = metalType === 'currency';
  const selectedCurrency = CURRENCIES.find(c => c.value === currencyType);

  useEffect(() => {
    setMounted(true);
    window.scrollTo(0, 0);
    publicAPI.getShopDetail(shopId)
      .then(res => { setShop(res.data.shop); setLoading(false); })
      .catch(err => { setError(err.response?.data?.message || 'Shop not found'); setLoading(false); });
  }, [shopId]);

  useEffect(() => {
    if (!user) return;
    setCustomerName(user.name || user.shopName || '');
    setCustomerEmail(user.email || '');
    if (user.role === 'customer') {
      getProfile()
        .then(res => {
          const c = res.data?.customer;
          if (c) {
            setCustomerName(c.name || '');
            setCustomerPhone(c.phoneNumber || '');
            setCustomerWhatsapp(c.whatsappNumber || '');
            setCustomerEmail(c.email || '');
            setCustomerAddress(c.address || '');
            setCustomerCity(c.city || '');
          }
        })
        .catch(() => {
          setCustomerPhone(user.phoneNumber || '');
          setCustomerWhatsapp(user.whatsappNumber || '');
        });
    } else {
      setCustomerPhone(user.phoneNumber || '');
      setCustomerWhatsapp(user.whatsappNumber || '');
    }
  }, [user]);

  useEffect(() => {
    const qty = quantity.trim();
    if (isCurrency) {
      if (!qty || isNaN(Number(qty)) || Number(qty) <= 0) {
        setQuantityError(qty ? 'Enter a valid amount' : '');
        setCalculatedPrice(null);
        return;
      }
      setQuantityError('');
      if (!shop?.currencies?.[currencyType]) { setCalculatedPrice(null); return; }
      const currData = shop.currencies[currencyType];
      const rate = orderType === 'buy' ? currData.sellRate : currData.buyRate;
      if (!rate) { setCalculatedPrice(null); return; }
      setCalculatedPrice({ rate, amount: Number(qty), total: Math.round(Number(qty) * rate * 100) / 100, isCurrency: true });
      return;
    }
    if (!qty || !/^\d*\.?\d*$/.test(qty)) {
      setQuantityError(qty ? 'Enter a valid number' : '');
      setCalculatedPrice(null);
      return;
    }
    const numQty = Number(qty);
    if (isNaN(numQty) || numQty <= 0 || numQty < 0.001) {
      setQuantityError(numQty < 0.001 ? 'Minimum 0.001' : 'Must be greater than 0');
      setCalculatedPrice(null);
      return;
    }
    setQuantityError('');
    if (!shop) return;
    let pricePerTola;
    if (metalType === 'gold') {
      pricePerTola = carat === '24k'
        ? (isBuy ? shop.prices?.sell_24k : shop.prices?.buy_24k)
        : (isBuy ? shop.prices?.sell_2385k : shop.prices?.buy_2385k);
    } else {
      pricePerTola = isBuy ? shop.prices?.sell_silver : shop.prices?.buy_silver;
    }
    if (!pricePerTola) { setCalculatedPrice(null); return; }
    const qtyInTola = unit === 'gram' ? numQty / 11.6638 : numQty;
    setCalculatedPrice({
      pricePerTola: Math.round(pricePerTola * 100) / 100,
      qtyInTola: Math.round(qtyInTola * 10000) / 10000,
      qtyInGram: Math.round(numQty * (unit === 'tola' ? 11.6638 : 1) * 100) / 100,
      total: Math.round(qtyInTola * pricePerTola * 100) / 100,
      isCurrency: false,
    });
  }, [quantity, unit, metalType, carat, currencyType, orderType, shop]);

  const handleQuantityChange = (e) => {
    const val = e.target.value;
    if (isCurrency) {
      if (val === '' || /^\d*\.?\d{0,2}$/.test(val)) setQuantity(val);
    } else {
      if (val === '' || /^\d*\.?\d{0,3}$/.test(val)) setQuantity(val);
    }
  };

 const handleSubmit = async (e) => {
  e.preventDefault();
  if (!customerName.trim()) { showToast('Please enter your full name'); return; }
  if (!customerPhone.trim()) { showToast('Please enter your phone number'); return; }
  if (phoneError || whatsappError) { showToast('Please fix the phone number errors first'); return; }
  if (!calculatedPrice || quantityError) { showToast('Please enter a valid quantity'); return; }
    setSubmitting(true);
    try {
      const res = await placeOrder({
        adminId: shopId, orderType, metalType,
        carat: metalType === 'currency' || metalType === 'silver' ? '24k' : carat,
        quantity: Number(quantity),
        unit: isCurrency ? currencyType : unit,
        paymentMethod, notes: notes.trim() || null,
        totalAmount: calculatedPrice.total,
        customerName: customerName.trim(), customerPhone: customerPhone.trim(),
        customerWhatsapp: customerWhatsapp.trim() || customerPhone.trim(),
        customerEmail: customerEmail.trim(),
        customerAddress: customerAddress.trim() || null,
        customerCity: customerCity.trim() || null,
      });
      setSuccess(true);
      setSuccessMessage(res.data?.message || `Request sent to ${shop?.shopName}`);
      window.scrollTo(0, 0);
     } catch (err) {
      showToast(err.response?.data?.message || 'Failed to send request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // ── Styles ──────────────────────────────────────────────
  const css = `
    @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500&family=Outfit:wght@300;400;500;600;700&display=swap');
    * { box-sizing: border-box; }
    body { background: ${T.bg}; }
    @keyframes spin { to { transform: rotate(360deg); } }
    @keyframes fadeUp {
      from { opacity: 0; transform: translateY(20px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.6; }
    }
    @keyframes shimmer {
      0% { background-position: -200% center; }
      100% { background-position: 200% center; }
    }
    .fade-up { animation: fadeUp 0.5s ease forwards; }
    .fade-up-1 { animation: fadeUp 0.5s 0.1s ease both; }
    .fade-up-2 { animation: fadeUp 0.5s 0.2s ease both; }
    .fade-up-3 { animation: fadeUp 0.5s 0.3s ease both; }
    .fade-up-4 { animation: fadeUp 0.5s 0.4s ease both; }
    input::placeholder { color: ${T.textDim}; }
    textarea::placeholder { color: ${T.textDim}; }
    input:-webkit-autofill { -webkit-box-shadow: 0 0 0 1000px ${T.bgInput} inset; -webkit-text-fill-color: ${T.text}; }
    .shine-text {
      background: linear-gradient(90deg, ${T.gold} 0%, #F0D080 40%, ${T.gold} 60%, #8B6428 100%);
      background-size: 200% auto;
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      animation: shimmer 4s linear infinite;
    }
    ::-webkit-scrollbar { width: 4px; }
    ::-webkit-scrollbar-track { background: ${T.bg}; }
    ::-webkit-scrollbar-thumb { background: ${T.goldDim}; border-radius: 2px; }
  `;

  // ── Loading State ────────────────────────────────────────
  if (loading) return (
    <div style={{ background: T.bg, minHeight: '100vh', fontFamily: "'Outfit', sans-serif" }}>
      <style>{css}</style>
      <Navbar />
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', flexDirection: 'column', gap: 20 }}>
        <Spinner />
        <p style={{ color: T.textDim, fontSize: 13, letterSpacing: '0.08em' }}>Loading shop details…</p>
      </div>
    </div>
  );

  // ── Error State ──────────────────────────────────────────
  if (error) return (
    <div style={{ background: T.bg, minHeight: '100vh', fontFamily: "'Outfit', sans-serif" }}>
      <style>{css}</style>
      <Navbar />
      <ToastContainer toasts={toasts} />
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', padding: '0 24px', textAlign: 'center' }}>
        <div style={{
          width: 72, height: 72, borderRadius: '50%', display: 'flex',
          alignItems: 'center', justifyContent: 'center', marginBottom: 24,
          background: 'rgba(224,90,78,0.12)', border: '1px solid rgba(224,90,78,0.2)',
        }}>
          <Icon d={icons.info} size={32} stroke={1.5} />
        </div>
        <h2 style={{ color: T.text, fontSize: 24, fontFamily: "'Cormorant Garamond', serif", fontWeight: 600, marginBottom: 10 }}>Shop Not Found</h2>
        <p style={{ color: T.textDim, fontSize: 14, marginBottom: 28 }}>{error}</p>
        <button onClick={() => navigate(-1)} style={{
          padding: '12px 28px', borderRadius: 12, border: 'none', cursor: 'pointer',
          background: `linear-gradient(135deg, ${T.gold}, ${T.goldDim})`,
          color: '#1A1408', fontWeight: 700, fontSize: 14, fontFamily: "'Outfit', sans-serif",
        }}>← Go Back</button>
      </div>
    </div>
  );

  // ── Success State ────────────────────────────────────────
  if (success) return (
    <div style={{ background: T.bg, minHeight: '100vh', fontFamily: "'Outfit', sans-serif" }}>
      <style>{css}</style>
      <Navbar />
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '70vh', padding: '0 24px', textAlign: 'center' }}>
        {/* Animated success ring */}
        <div style={{ position: 'relative', width: 100, height: 100, marginBottom: 32 }}>
          <div style={{
            position: 'absolute', inset: 0, borderRadius: '50%',
            border: `2px solid ${accent}30`,
            animation: 'pulse 2s ease infinite',
          }} />
          <div style={{
            position: 'absolute', inset: 8, borderRadius: '50%',
            background: `${accent}14`, border: `1.5px solid ${accent}40`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Icon d={icons.check} size={36} stroke={2} style={{ color: accent }} />
          </div>
        </div>
        <h2 style={{
          fontFamily: "'Cormorant Garamond', serif", fontSize: 36, fontWeight: 700,
          color: T.text, marginBottom: 12, letterSpacing: '-0.01em',
        }}>Request Sent!</h2>
        <p style={{ color: T.textMid, fontSize: 15, maxWidth: 360, lineHeight: 1.6, marginBottom: 8 }}>
          {successMessage}
        </p>
        <p style={{ color: T.textDim, fontSize: 13, maxWidth: 340, lineHeight: 1.7, marginBottom: 40 }}>
          {shop?.shopName} will review your request and contact you shortly.
        </p>
        <div style={{ display: 'flex', gap: 12 }}>
          <button onClick={() => navigate('/')} style={{
            padding: '13px 28px', borderRadius: 12, border: 'none', cursor: 'pointer',
            background: `linear-gradient(135deg, ${T.gold}, ${T.goldDim})`,
            color: '#1A1408', fontWeight: 600, fontSize: 14, fontFamily: "'Outfit', sans-serif",
            letterSpacing: '0.02em',
          }}>Back to Home</button>
          <button onClick={() => navigate('/my-orders')} style={{
            padding: '13px 28px', borderRadius: 12, cursor: 'pointer',
            background: 'transparent', border: `1px solid ${T.border}`,
            color: T.textMid, fontWeight: 500, fontSize: 14, fontFamily: "'Outfit', sans-serif",
          }}>View My Orders</button>
        </div>
      </div>
      <Footer />
    </div>
  );

  // ── Main Form ────────────────────────────────────────────
  return (
    <div style={{ background: T.bg, minHeight: '100vh', fontFamily: "'Outfit', sans-serif", color: T.text }}>
      <style>{css}</style>
      <Navbar />

      {/* ── Hero Header ── */}
      <div style={{
        position: 'relative', paddingTop: 88, paddingBottom: 40,
        overflow: 'hidden',
      }}>
        {/* Ambient glow */}
        <div style={{
          position: 'absolute', top: -60, left: '50%', transform: 'translateX(-50%)',
          width: 600, height: 300, borderRadius: '50%',
          background: `radial-gradient(ellipse, ${accentGlow} 0%, transparent 70%)`,
          pointerEvents: 'none',
        }} />

        <div style={{ maxWidth: 720, margin: '0 auto', padding: '0 24px', position: 'relative' }}>
          <button onClick={() => navigate(-1)} style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            background: 'none', border: 'none', cursor: 'pointer',
            color: T.textDim, fontSize: 13, marginBottom: 28, padding: 0,
            transition: 'color 0.2s',
          }} onMouseEnter={e => e.currentTarget.style.color = accent}
            onMouseLeave={e => e.currentTarget.style.color = T.textDim}>
            <Icon d={icons.arrow} size={14} />
            Back to shop
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }} className="fade-up">
            {/* Shop avatar */}
            {shop?.shopLogo ? (
              <img src={shop.shopLogo} alt={shop.shopName}
                style={{ width: 64, height: 64, borderRadius: 16, objectFit: 'cover', border: `1.5px solid ${T.border}` }} />
            ) : (
              <div style={{
                width: 64, height: 64, borderRadius: 16, flexShrink: 0,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 26, fontWeight: 800, fontFamily: "'Cormorant Garamond', serif",
                background: `linear-gradient(135deg, ${accentGlow}, transparent)`,
                border: `1.5px solid ${accent}30`, color: accent,
              }}>
                {shop?.shopName?.charAt(0) || 'G'}
              </div>
            )}

            <div>
              {/* Order type pill */}
              <div style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                padding: '4px 12px', borderRadius: 20, marginBottom: 8,
                background: `${accent}14`, border: `1px solid ${accent}30`,
                fontSize: 11, fontWeight: 700, letterSpacing: '0.1em',
                textTransform: 'uppercase', color: accent,
              }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: accent, animation: 'pulse 2s ease infinite' }} />
                {isBuy ? 'Purchase Order' : 'Sale Order'}
              </div>
              <h1 style={{
                fontFamily: "'Cormorant Garamond', serif",
                fontSize: 'clamp(22px, 4vw, 32px)', fontWeight: 700,
                color: T.text, margin: 0, lineHeight: 1.15, letterSpacing: '-0.01em',
              }}>
                {isBuy ? 'Buy from' : 'Sell to'}{' '}
                <span className="shine-text">{shop?.shopName}</span>
              </h1>
              {(shop?.city || shop?.phoneNumber) && (
                <p style={{ color: T.textDim, fontSize: 13, marginTop: 4 }}>
                  {[shop.city, shop.phoneNumber].filter(Boolean).join(' · ')}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Form Body ── */}
      <div style={{ maxWidth: 720, margin: '0 auto', padding: '0 24px 80px' }}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

          {/* ── Contact Details Card ── */}
          <Card style={{ opacity: 0, animation: 'fadeUp 0.5s 0.1s ease forwards' }}>
            <SectionHeader iconKey="user" title="Your Contact Details" />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div style={{ gridColumn: '1 / -1' }}>
                <Label>Full Name *</Label>
                <InputField icon="user" type="text" value={customerName}
                  onChange={e => setCustomerName(e.target.value)}
                  placeholder="Enter your full name" required />
              </div>
             <div>
  <Label>Phone Number *</Label>
  <InputField
    icon="phone"
    type="tel"
    value={customerPhone}
    onChange={e => {
      const val = e.target.value.replace(/\D/g, '');
      if (val.length <= 11) {
        setCustomerPhone(val);
        setPhoneError('');
      }
    }}
    onBlur={() => {
      if (customerPhone && customerPhone.length < 11) {
        setPhoneError('Must be 11 digits (e.g. 03001234567)');
      }
    }}
    placeholder="03001234567"
    maxLength={11}
    required
  />
  {phoneError && (
    <p style={{ color: T.danger, fontSize: 12, marginTop: 6 }}>⚠ {phoneError}</p>
  )}
</div>
              <div>
  <Label>WhatsApp</Label>
  <InputField
    icon="whatsapp"
    type="tel"
    value={customerWhatsapp}
    onChange={e => {
      const val = e.target.value.replace(/\D/g, '');
      if (val.length <= 11) {
        setCustomerWhatsapp(val);
        setWhatsappError('');
      }
    }}
    onBlur={() => {
      if (customerWhatsapp && customerWhatsapp.length < 11) {
        setWhatsappError('Must be 11 digits (e.g. 03001234567)');
      }
    }}
    placeholder="03001234567"
    maxLength={11}
  />
  {whatsappError && (
    <p style={{ color: T.danger, fontSize: 12, marginTop: 6 }}>⚠ {whatsappError}</p>
  )}
</div>
              <div style={{ gridColumn: '1 / -1' }}>
                <Label>Email</Label>
                <InputField icon="mail" type="email" value={customerEmail}
                  onChange={e => setCustomerEmail(e.target.value)}
                  placeholder="your@email.com"
                  readOnly={!!user?.email} />
              </div>
              <div>
                <Label>City</Label>
                <InputField icon="map" type="text" value={customerCity}
                  onChange={e => setCustomerCity(e.target.value)}
                  placeholder="Your city" />
              </div>
              <div>
                <Label>Address</Label>
                <InputField icon="home" type="text" value={customerAddress}
                  onChange={e => setCustomerAddress(e.target.value)}
                  placeholder="Your address" />
              </div>
            </div>
          </Card>

          {/* ── Order Details Card ── */}
          <Card style={{ opacity: 0, animation: 'fadeUp 0.5s 0.2s ease forwards' }}>
            <SectionHeader iconKey="cart" title="Order Details"
              badge={{ label: isBuy ? 'Buying' : 'Selling', bg: `${accent}14`, color: accent }} />

            {/* Metal/Currency Selection */}
            <div style={{ marginBottom: 20 }}>
              <Label>I want to {isBuy ? 'buy' : 'sell'}</Label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                {METALS.map(({ value, label, emoji, desc }) => (
                  <Chip key={value} accent={accent}
                    selected={metalType === value}
                    onClick={() => { setMetalType(value); setQuantity(''); setCalculatedPrice(null); }}
                    left={emoji} label={label} sub={desc} />
                ))}
              </div>
            </div>

            {/* Gold Purity */}
            {metalType === 'gold' && (
              <div style={{ marginBottom: 20 }}>
                <Label>Purity</Label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  {[
                    { value: '24k', label: '24 Karat', purity: '99.9% Pure', sub: 'Investment grade', color: '#F0D080' },
                    { value: '23.85k', label: '23.85 Karat', purity: '99.4% Pure', sub: 'Commercial grade', color: '#D4A850' },
                  ].map(({ value, label, purity, sub, color }) => (
                    <Chip key={value} accent={color}
                      selected={carat === value} onClick={() => setCarat(value)}
                      left={
                        <span style={{
                          width: 28, height: 28, borderRadius: 8, flexShrink: 0,
                          background: `${color}18`, border: `1px solid ${color}30`,
                          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                          fontFamily: "'Cormorant Garamond', serif",
                          fontSize: 12, fontWeight: 700, color, lineHeight: 1,
                        }}>Au</span>
                      }
                      label={label} sub={sub}
                      right={<span style={{ color }}>{purity}</span>}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Currency Selection */}
            {isCurrency && (
              <div style={{ marginBottom: 20 }}>
                <Label>Select Currency</Label>
                {CURRENCIES.filter(c => shop?.currencies?.[c.value]).length === 0 ? (
                  <p style={{ color: T.textDim, fontSize: 13, textAlign: 'center', padding: '16px 0' }}>
                    No currency rates available for this shop.
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                    {CURRENCIES.filter(c => shop?.currencies?.[c.value]).map(({ value, label, flag, symbol }) => {
                      const rate = orderType === 'buy'
                        ? shop.currencies[value].sellRate
                        : shop.currencies[value].buyRate;
                      return (
                        <Chip key={value} accent={accent}
                          selected={currencyType === value}
                          onClick={() => { setCurrencyType(value); setQuantity(''); setCalculatedPrice(null); }}
                          left={flag} label={label} sub={value}
                          right={rate ? `${symbol}1 = PKR ${Math.round(rate)}` : undefined}
                        />
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Quantity Input */}
            {(!isCurrency || (isCurrency && shop?.currencies?.[currencyType])) && (
              <div style={{ marginBottom: 24 }}>
                <Label>{isCurrency ? `Amount in ${currencyType}` : 'Quantity'}</Label>
                <div style={{ display: 'flex', gap: 10, alignItems: 'stretch' }}>
                  {/* Input with leading currency symbol or scale icon */}
                  <div style={{ flex: 1, position: 'relative' }}>
                    {isCurrency && selectedCurrency ? (
                      <span style={{
                        position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)',
                        fontSize: 18, lineHeight: 1, pointerEvents: 'none',
                      }}>{selectedCurrency.flag}</span>
                    ) : (
                      <span style={{
                        position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)',
                        color: T.textDim, display: 'flex', pointerEvents: 'none',
                      }}>
                        <Icon d={icons.scale} size={16} />
                      </span>
                    )}
                    <input
                      type="text" inputMode="decimal"
                      value={quantity} onChange={handleQuantityChange}
                      placeholder={isCurrency ? '0.00' : '0.000'}
                      style={{
                        width: '100%', paddingLeft: isCurrency ? 44 : 42, paddingRight: 16,
                        paddingTop: 16, paddingBottom: 16,
                        background: T.bgInput, borderRadius: 12, outline: 'none',
                        border: `1.5px solid ${quantityError ? T.danger + '60' : T.border}`,
                        color: T.text, fontSize: 22, fontWeight: 700,
                        fontFamily: "'Outfit', monospace",
                        letterSpacing: '0.04em',
                        transition: 'border-color 0.2s, box-shadow 0.2s',
                        boxShadow: quantityError ? `0 0 0 3px ${T.danger}20` : 'none',
                      }}
                      onFocus={e => {
                        if (!quantityError) {
                          e.target.style.borderColor = accent + '60';
                          e.target.style.boxShadow = `0 0 0 3px ${accentGlow}`;
                        }
                      }}
                      onBlur={e => {
                        e.target.style.borderColor = quantityError ? T.danger + '60' : T.border;
                        e.target.style.boxShadow = quantityError ? `0 0 0 3px ${T.danger}20` : 'none';
                      }}
                    />
                  </div>

                  {/* Unit toggle or currency badge */}
                  {!isCurrency ? (
                    <div style={{
                      display: 'flex', borderRadius: 12, overflow: 'hidden',
                      border: `1px solid ${T.border}`, flexShrink: 0,
                    }}>
                      {UNITS.map(u => (
                        <button key={u.value} type="button" onClick={() => setUnit(u.value)}
                          style={{
                            padding: '0 18px', cursor: 'pointer', border: 'none', outline: 'none',
                            background: unit === u.value ? `${accent}14` : T.bgInput,
                            color: unit === u.value ? accent : T.textDim,
                            transition: 'all 0.18s', display: 'flex', flexDirection: 'column',
                            alignItems: 'center', justifyContent: 'center', gap: 2,
                          }}>
                          <span style={{ fontSize: 13, fontWeight: 700 }}>{u.label}</span>
                          <span style={{ fontSize: 10 }}>{u.sub}</span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div style={{
                      padding: '0 18px', borderRadius: 12, display: 'flex',
                      alignItems: 'center', justifyContent: 'center',
                      background: `${accent}14`, border: `1px solid ${accent}30`,
                      color: accent, fontWeight: 700, fontSize: 14, flexShrink: 0,
                    }}>
                      {currencyType}
                    </div>
                  )}
                </div>
                {quantityError && (
                  <p style={{ color: T.danger, fontSize: 12, marginTop: 8, marginLeft: 2 }}>
                    ⚠ {quantityError}
                  </p>
                )}
              </div>
            )}

            {/* Price Breakdown */}
            {calculatedPrice && !quantityError && (
              <div style={{
                borderRadius: 16, overflow: 'hidden',
                border: `1px solid ${accent}28`,
                marginBottom: 24,
              }}>
                {/* Header strip */}
                <div style={{
                  padding: '12px 20px', display: 'flex', alignItems: 'center', gap: 8,
                  background: `${accent}0C`, borderBottom: `1px solid ${accent}18`,
                }}>
                  <span style={{ color: accent, display: 'flex' }}>
                    <Icon d={icons.dollar} size={16} />
                  </span>
                  <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: accent }}>
                    Price Estimate
                  </span>
                </div>

                <div style={{ padding: '20px 20px 0' }}>
                  {isCurrency ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 20 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: 13, color: T.textMid }}>Exchange Rate</span>
                        <span style={{ fontSize: 13, fontFamily: 'monospace', fontWeight: 600, color: T.text }}>
                          {selectedCurrency?.symbol}1 = PKR {calculatedPrice.rate.toFixed(2)}
                        </span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: 13, color: T.textMid }}>Amount</span>
                        <span style={{ fontSize: 13, fontFamily: 'monospace', fontWeight: 600, color: T.text }}>
                          {selectedCurrency?.symbol}{calculatedPrice.amount.toLocaleString('en', { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 20 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: 13, color: T.textMid }}>Rate per Tola</span>
                        <span style={{ fontSize: 13, fontFamily: 'monospace', fontWeight: 600, color: T.text }}>
                          PKR {calculatedPrice.pricePerTola.toLocaleString('en')}
                        </span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: 13, color: T.textMid }}>Quantity</span>
                        <div style={{ textAlign: 'right' }}>
                          <span style={{ fontSize: 13, fontWeight: 600, color: T.text }}>{quantity} {unit}</span>
                          <span style={{ fontSize: 11, color: T.textDim, display: 'block' }}>= {calculatedPrice.qtyInTola.toFixed(4)} tola</span>
                        </div>
                      </div>
                      {/* Per-gram mini-stats */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, paddingTop: 4 }}>
                        {[
                          { label: 'In Grams', value: `${calculatedPrice.qtyInGram.toFixed(2)}g` },
                          { label: 'Rate/Gram', value: `PKR ${Math.round(calculatedPrice.pricePerTola / 11.6638)}` },
                        ].map(({ label, value }) => (
                          <div key={label} style={{
                            background: T.bgInput, borderRadius: 10, padding: '8px 12px',
                            border: `1px solid ${T.border}`,
                          }}>
                            <p style={{ fontSize: 10, color: T.textDim, margin: 0, marginBottom: 3, textTransform: 'uppercase', letterSpacing: '0.08em' }}>{label}</p>
                            <p style={{ fontSize: 12, fontFamily: 'monospace', fontWeight: 600, color: T.textMid, margin: 0 }}>{value}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Total */}
                <div style={{
                  margin: '0 16px 16px',
                  background: `linear-gradient(135deg, ${accent}12, ${accent}06)`,
                  border: `1px solid ${accent}22`,
                  borderRadius: 14, padding: '20px 24px', textAlign: 'center',
                }}>
                  <p style={{
                    fontSize: 10, fontWeight: 700, letterSpacing: '0.14em',
                    textTransform: 'uppercase', color: `${accent}80`, marginBottom: 6,
                  }}>Estimated Total</p>
                  <p style={{
                    fontFamily: "'Cormorant Garamond', serif", fontWeight: 700,
                    fontSize: 'clamp(28px, 5vw, 40px)',
                    color: accent, margin: 0, lineHeight: 1,
                    letterSpacing: '-0.02em',
                  }}>
                    PKR {calculatedPrice.total.toLocaleString('en-PK', { minimumFractionDigits: 2 })}
                  </p>
                  <p style={{ fontSize: 11, color: T.textDim, marginTop: 8 }}>
                    * Final price confirmed at time of payment
                  </p>
                </div>
              </div>
            )}

            {/* Payment Method */}
            <div style={{ marginBottom: 24 }}>
              <Label>Payment Method</Label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                {PAYMENT_METHODS.map(({ value, label, emoji, desc }) => (
                  <Chip key={value} accent={accent}
                    selected={paymentMethod === value}
                    onClick={() => setPaymentMethod(value)}
                    left={emoji} label={label} sub={desc} />
                ))}
              </div>
            </div>

            {/* Notes */}
            <div>
              <Label>Special Instructions (optional)</Label>
              <textarea
                value={notes} onChange={e => setNotes(e.target.value)}
                placeholder="Any special requests or notes for the shop…"
                rows={3}
                style={{
                  width: '100%', padding: '14px 16px',
                  background: T.bgInput, border: `1px solid ${T.border}`,
                  borderRadius: 12, color: T.text, fontSize: 14,
                  resize: 'vertical', outline: 'none', fontFamily: "'Outfit', sans-serif",
                  lineHeight: 1.6, transition: 'border-color 0.2s, box-shadow 0.2s',
                }}
                onFocus={e => {
                  e.target.style.borderColor = T.borderHover;
                  e.target.style.boxShadow = `0 0 0 3px ${accentGlow}`;
                }}
                onBlur={e => {
                  e.target.style.borderColor = T.border;
                  e.target.style.boxShadow = 'none';
                }}
              />
            </div>
          </Card>

          {/* ── Submit Button ── */}
          <div style={{ opacity: 0, animation: 'fadeUp 0.5s 0.35s ease forwards' }}>
            <button
              type="submit"
              disabled={!calculatedPrice || submitting || !!quantityError}
              style={{
                width: '100%', padding: '18px 24px',
                borderRadius: 16, border: 'none', cursor: calculatedPrice && !quantityError ? 'pointer' : 'not-allowed',
                background: calculatedPrice && !quantityError
                  ? isBuy
                    ? `linear-gradient(135deg, ${T.teal}, ${T.tealDim})`
                    : `linear-gradient(135deg, ${T.gold}, ${T.goldDim})`
                  : 'rgba(255,255,255,0.04)',
                color: calculatedPrice && !quantityError ? '#0A1210' : T.textDim,
                fontSize: 16, fontWeight: 700, fontFamily: "'Outfit', sans-serif",
                letterSpacing: '0.03em',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
                opacity: submitting ? 0.7 : 1,
                transition: 'all 0.2s',
                boxShadow: calculatedPrice && !quantityError
                  ? `0 8px 32px ${accentGlow}`
                  : 'none',
                transform: 'translateY(0)',
              }}
              onMouseEnter={e => {
                if (calculatedPrice && !quantityError && !submitting)
                  e.currentTarget.style.transform = 'translateY(-1px)';
              }}
              onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; }}
            >
              {submitting ? (
                <>
                  <div style={{
                    width: 18, height: 18, borderRadius: '50%',
                    border: '2px solid #0A121040', borderTopColor: '#0A1210',
                    animation: 'spin 0.8s linear infinite',
                  }} />
                  Sending Request…
                </>
              ) : (
                <>
                  <Icon d={icons.send} size={18} />
                  Submit {isBuy ? 'Buy' : 'Sell'} Request to {shop?.shopName}
                </>
              )}
            </button>

            {/* Trust line */}
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              gap: 6, marginTop: 16,
            }}>
              <Icon d={icons.shield} size={14} style={{ color: T.textDim }} />
              <span style={{ fontSize: 12, color: T.textDim }}>
                Prices are locked at the time of payment · Secure &amp; confidential
              </span>
            </div>
          </div>

        </form>
      </div>

      <Footer />
    </div>
  );
}