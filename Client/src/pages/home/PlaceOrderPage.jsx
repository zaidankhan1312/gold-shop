import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { publicAPI } from '../../services/publicApi';
import { placeOrder, getProfile } from '../../services/customerApi';
import Navbar from '../../components/HomePage/Navbar';
import Footer from '../../components/HomePage/Footer';
import {
  HiOutlineCurrencyDollar, HiOutlineShoppingCart,
  HiOutlineInformationCircle, HiOutlineUser,
  HiOutlinePhone, HiOutlineMail, HiOutlineLocationMarker,
  HiOutlineHome, HiOutlineScale, HiOutlineShieldCheck,
  HiOutlineCheck, HiOutlineArrowLeft
} from 'react-icons/hi';

const METALS = [
  { value: 'gold', label: 'Gold', icon: '🪙', carats: ['24k', '23.85k'] },
  { value: 'silver', label: 'Silver', icon: '🥈', carats: ['999'] },
];

const UNITS = [
  { value: 'tola', label: 'Tola', sublabel: '11.66g' },
  { value: 'gram', label: 'Gram', sublabel: '0.0857 tola' },
];

const PAYMENT_METHODS = [
  { value: 'cash', label: 'Cash', icon: '💵' },
  { value: 'bank', label: 'Bank Transfer', icon: '🏦' },
  { value: 'online', label: 'Online', icon: '📱' },
];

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

  // Customer details
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerWhatsapp, setCustomerWhatsapp] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [customerCity, setCustomerCity] = useState('');

  // Order details
  const [metalType, setMetalType] = useState('gold');
  const [carat, setCarat] = useState('24k');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('tola');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [notes, setNotes] = useState('');
  const [calculatedPrice, setCalculatedPrice] = useState(null);
  const [quantityError, setQuantityError] = useState('');

  // Fetch shop details
  useEffect(() => {
    window.scrollTo(0, 0);
    publicAPI.getShopDetail(shopId)
      .then(res => {
        setShop(res.data.shop);
        setLoading(false);
      })
      .catch(err => {
        setError(err.response?.data?.message || 'Shop not found');
        setLoading(false);
      });
  }, [shopId]);

  // Fetch customer profile
  useEffect(() => {
    if (user) {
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
    }
  }, [user]);

  // Calculate price
  useEffect(() => {
    const qty = quantity.trim();
    if (!qty || !/^\d*\.?\d*$/.test(qty)) {
      setQuantityError(qty ? 'Please enter a valid number' : '');
      setCalculatedPrice(null);
      return;
    }
    const numQty = Number(qty);
    if (isNaN(numQty) || numQty <= 0) {
      setQuantityError('Quantity must be greater than 0');
      setCalculatedPrice(null);
      return;
    }
    if (numQty < 0.001) {
      setQuantityError('Minimum quantity is 0.001');
      setCalculatedPrice(null);
      return;
    }
    setQuantityError('');

    if (!shop) return;

    let pricePerTola;
    if (metalType === 'gold') {
      pricePerTola = carat === '24k'
        ? (orderType === 'buy' ? shop.prices?.sell_24k : shop.prices?.buy_24k)
        : (orderType === 'buy' ? shop.prices?.sell_2385k : shop.prices?.buy_2385k);
    } else {
      pricePerTola = orderType === 'buy' ? shop.prices?.sell_silver : shop.prices?.buy_silver;
    }

    if (!pricePerTola) { setCalculatedPrice(null); return; }

    const qtyInTola = unit === 'gram' ? numQty / 11.6638 : numQty;
    const total = qtyInTola * pricePerTola;

    setCalculatedPrice({
      pricePerTola: Math.round(pricePerTola * 100) / 100,
      qtyInTola: Math.round(qtyInTola * 10000) / 10000,
      qtyInGram: Math.round(numQty * (unit === 'tola' ? 11.6638 : 1) * 100) / 100,
      total: Math.round(total * 100) / 100,
    });
  }, [quantity, unit, metalType, carat, orderType, shop]);

  const handleQuantityChange = (e) => {
    const val = e.target.value;
    if (val === '' || /^\d*\.?\d{0,3}$/.test(val)) setQuantity(val);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!customerName.trim()) { alert('Please enter your name'); return; }
    if (!customerPhone.trim()) { alert('Please enter your phone number'); return; }
    if (!calculatedPrice || quantityError) { alert('Please enter a valid quantity'); return; }

    setSubmitting(true);
    try {
      const res = await placeOrder({
        adminId: shopId,
        orderType,
        metalType,
        carat: metalType === 'silver' ? '24k' : carat,
        quantity: Number(quantity),
        unit,
        paymentMethod,
        notes: notes.trim() || null,
        totalAmount: calculatedPrice.total,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerWhatsapp: customerWhatsapp.trim() || customerPhone.trim(),
        customerEmail: customerEmail.trim(),
        customerAddress: customerAddress.trim() || null,
        customerCity: customerCity.trim() || null,
      });
      setSuccess(true);
      setSuccessMessage(res.data?.message || `Your request has been sent to ${shop?.shopName}`);
      window.scrollTo(0, 0);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to send request');
    } finally {
      setSubmitting(false);
    }
  };

  const isBuy = orderType === 'buy';
  const accentColor = isBuy ? '#6aab9c' : '#c9a84c';
  const accentLight = isBuy ? 'rgba(106,171,156,0.15)' : 'rgba(201,168,76,0.15)';

  if (loading) {
    return (
      <div className="bg-[#0a0804] min-h-screen">
        <Navbar />
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="relative w-12 h-12">
            <div className="absolute inset-0 rounded-full border-2 border-[#c9a84c]/20" />
            <div className="absolute inset-0 rounded-full border-2 border-t-[#c9a84c] animate-spin" />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-[#0a0804] min-h-screen">
        <Navbar />
        <div className="flex flex-col items-center justify-center min-h-[60vh] px-4 text-center">
          <p className="text-5xl mb-5">⚠️</p>
          <h2 className="text-2xl font-bold text-white mb-3" style={{ fontFamily: '"Playfair Display", serif' }}>Error</h2>
          <p className="text-[#6b6040] mb-6">{error}</p>
          <button onClick={() => navigate(-1)}
            className="px-6 py-3 rounded-xl font-bold text-[#0a0804]"
            style={{ background: 'linear-gradient(135deg, #c9a84c, #8b6914)' }}>
            ← Go Back
          </button>
        </div>
      </div>
    );
  }

  // Success state
  if (success) {
    return (
      <div className="bg-[#0a0804] min-h-screen">
        <Navbar />
        <div className="flex flex-col items-center justify-center min-h-[70vh] px-4 text-center">
          <div className="w-24 h-24 rounded-full flex items-center justify-center mb-6"
            style={{ background: `${accentColor}20`, border: `2px solid ${accentColor}40` }}>
            <HiOutlineCheck className="w-12 h-12" style={{ color: accentColor }} />
          </div>
          <h2 className="text-3xl font-black text-white mb-3" style={{ fontFamily: '"Playfair Display", serif' }}>
            Request Sent!
          </h2>
          <p className="text-[#8b7340] text-lg mb-2">{successMessage}</p>
          <p className="text-[#4a3e20] text-sm mb-8 max-w-md">
            {shop?.shopName} will review your request and respond shortly. 
            You can track your order status in My Orders.
          </p>
          <div className="flex gap-4">
            <button onClick={() => navigate('/')}
              className="px-6 py-3 rounded-xl font-bold text-[#0a0804]"
              style={{ background: 'linear-gradient(135deg, #c9a84c, #8b6914)' }}>
              Back to Home
            </button>
            <button onClick={() => navigate('/my-orders')}
              className="px-6 py-3 rounded-xl font-bold text-[#c9a84c] border border-[#c9a84c]/30"
              style={{ background: 'rgba(201,168,76,0.05)' }}>
              View My Orders
            </button>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="bg-[#0a0804] min-h-screen">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700;900&display=swap');
        .serif { font-family: "Playfair Display", Georgia, serif; }
        @keyframes shimmer {
          0%, 100% { opacity: 0.4; }
          50% { opacity: 0.8; }
        }
      `}</style>

      <Navbar />

      {/* Page Header */}
      <div className="pt-20 pb-8 px-4" style={{ background: 'linear-gradient(to bottom, #0a0804, #060503)' }}>
        <div className="max-w-4xl mx-auto">
          <button onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-sm text-[#6b6040] hover:text-[#c9a84c] transition-colors mb-4">
            <HiOutlineArrowLeft className="w-4 h-4" />
            Back to Shop
          </button>
          <div className="flex items-center gap-4">
            {shop?.shopLogo ? (
              <img src={shop.shopLogo} alt={shop.shopName} className="w-16 h-16 rounded-2xl object-cover border-2 border-[#c9a84c]/20" />
            ) : (
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl font-black"
                style={{ background: 'linear-gradient(135deg, rgba(201,168,76,0.15), rgba(201,168,76,0.05))', border: '2px solid rgba(201,168,76,0.2)', color: '#c9a84c' }}>
                {shop?.shopName?.charAt(0) || 'G'}
              </div>
            )}
            <div>
              <h1 className="serif text-3xl font-black text-white">
                {isBuy ? 'Buy from' : 'Sell to'} {shop?.shopName}
              </h1>
              <p className="text-[#6b6040] text-sm mt-1">
                {shop?.city && `${shop.city} · `}{shop?.phoneNumber || ''}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Form */}
      <div className="max-w-4xl mx-auto px-4 pb-20">
        <form onSubmit={handleSubmit} className="space-y-8">
          
          {/* ─── Customer Details Card ──────────────────────── */}
          <div className="rounded-2xl p-6 space-y-4"
            style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(201,168,76,0.1)' }}>
            <div className="flex items-center gap-3 pb-3 border-b border-[#c9a84c]/10">
              <HiOutlineUser className="w-5 h-5 text-[#c9a84c]" />
              <h3 className="text-sm font-bold uppercase tracking-widest text-[#8b7340]">Your Contact Details</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-[#4a3e20] mb-1.5 block">Full Name *</label>
                <div className="relative">
                  <HiOutlineUser className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#4a3e20]" />
                  <input type="text" value={customerName} onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Enter your full name" required
                    className="w-full pl-10 pr-4 py-3.5 rounded-xl text-white text-sm transition-all"
                    style={{ background: 'rgba(255,255,255,0.015)', border: '1px solid rgba(201,168,76,0.12)' }} />
                </div>
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase tracking-widest text-[#4a3e20] mb-1.5 block">Phone Number *</label>
                <div className="relative">
                  <HiOutlinePhone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#4a3e20]" />
                  <input type="tel" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+92 300 1234567" required
                    className="w-full pl-10 pr-4 py-3.5 rounded-xl text-white text-sm transition-all"
                    style={{ background: 'rgba(255,255,255,0.015)', border: '1px solid rgba(201,168,76,0.12)' }} />
                </div>
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase tracking-widest text-[#4a3e20] mb-1.5 block">WhatsApp</label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm">📱</span>
                  <input type="tel" value={customerWhatsapp} onChange={(e) => setCustomerWhatsapp(e.target.value)}
                    placeholder="WhatsApp number"
                    className="w-full pl-10 pr-4 py-3.5 rounded-xl text-white text-sm transition-all"
                    style={{ background: 'rgba(255,255,255,0.015)', border: '1px solid rgba(201,168,76,0.12)' }} />
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-[#4a3e20] mb-1.5 block">Email</label>
                <div className="relative">
                  <HiOutlineMail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#4a3e20]" />
                  <input type="email" value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="your@email.com" readOnly={!!user?.email}
                    className="w-full pl-10 pr-4 py-3.5 rounded-xl text-white text-sm transition-all"
                    style={{ background: 'rgba(255,255,255,0.015)', border: '1px solid rgba(201,168,76,0.12)' }} />
                </div>
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase tracking-widest text-[#4a3e20] mb-1.5 block">City</label>
                <div className="relative">
                  <HiOutlineLocationMarker className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#4a3e20]" />
                  <input type="text" value={customerCity} onChange={(e) => setCustomerCity(e.target.value)}
                    placeholder="Your city"
                    className="w-full pl-10 pr-4 py-3.5 rounded-xl text-white text-sm transition-all"
                    style={{ background: 'rgba(255,255,255,0.015)', border: '1px solid rgba(201,168,76,0.12)' }} />
                </div>
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase tracking-widest text-[#4a3e20] mb-1.5 block">Address</label>
                <div className="relative">
                  <HiOutlineHome className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#4a3e20]" />
                  <input type="text" value={customerAddress} onChange={(e) => setCustomerAddress(e.target.value)}
                    placeholder="Your address"
                    className="w-full pl-10 pr-4 py-3.5 rounded-xl text-white text-sm transition-all"
                    style={{ background: 'rgba(255,255,255,0.015)', border: '1px solid rgba(201,168,76,0.12)' }} />
                </div>
              </div>
            </div>
          </div>

          {/* ─── Order Details Card ─────────────────────────── */}
          <div className="rounded-2xl p-6 space-y-5"
            style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(201,168,76,0.1)' }}>
            <div className="flex items-center gap-3 pb-3 border-b border-[#c9a84c]/10">
              <HiOutlineShoppingCart className="w-5 h-5 text-[#c9a84c]" />
              <h3 className="text-sm font-bold uppercase tracking-widest text-[#8b7340]">Order Details</h3>
              <span className="ml-auto px-3 py-1 rounded-lg text-[10px] font-bold" style={{ background: accentLight, color: accentColor }}>
                {isBuy ? 'BUYING' : 'SELLING'}
              </span>
            </div>

            {/* Metal Selection */}
            <div>
              <label className="text-[10px] font-bold uppercase tracking-widest text-[#4a3e20] mb-3 block">Select Metal</label>
              <div className="grid grid-cols-2 gap-3">
                {METALS.map(({ value, label, icon }) => (
                  <button key={value} type="button"
                    onClick={() => { setMetalType(value); if (value === 'silver') setCarat('24k'); else setCarat('24k'); }}
                    className="p-4 rounded-xl text-center transition-all duration-200 hover:scale-[1.02]"
                    style={{
                      background: metalType === value ? accentLight : 'rgba(255,255,255,0.015)',
                      border: metalType === value ? `2px solid ${accentColor}40` : '1px solid rgba(201,168,76,0.1)',
                    }}>
                    <span className="text-3xl block mb-2">{icon}</span>
                    <span className="text-sm font-bold text-white">{label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Carat for Gold */}
            {metalType === 'gold' && (
              <div>
                <label className="text-[10px] font-bold uppercase tracking-widest text-[#4a3e20] mb-3 block">Purity</label>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { value: '24k', label: '24K', desc: '99.9% Pure', color: '#f0d080' },
                    { value: '23.85k', label: '23.85K', desc: '99.4% Pure', color: '#d4a850' },
                  ].map(({ value, label, desc, color }) => (
                    <button key={value} type="button" onClick={() => setCarat(value)}
                      className="p-4 rounded-xl text-center transition-all duration-200 hover:scale-[1.02]"
                      style={{
                        background: carat === value ? accentLight : 'rgba(255,255,255,0.015)',
                        border: carat === value ? `2px solid ${color}50` : '1px solid rgba(201,168,76,0.1)',
                      }}>
                      <div className="w-10 h-10 rounded-xl mx-auto mb-2 flex items-center justify-center"
                        style={{ background: `${color}15`, border: `1px solid ${color}30` }}>
                        <span className="text-lg font-black" style={{ color }}>G</span>
                      </div>
                      <p className="text-sm font-bold text-white">{label}</p>
                      <p className="text-[10px] text-[#4a3e20]">{desc}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity */}
            <div>
              <label className="text-[10px] font-bold uppercase tracking-widest text-[#4a3e20] mb-3 block">Quantity</label>
              <div className="flex gap-3">
                <div className="flex-1 relative">
                  <HiOutlineScale className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#4a3e20]" />
                  <input type="text" inputMode="decimal" value={quantity} onChange={handleQuantityChange}
                    placeholder="0.000"
                    className={`w-full pl-10 pr-4 py-4 rounded-xl text-white text-xl font-mono font-bold transition-all ${
                      quantityError ? 'border-red-500/50' : ''
                    }`}
                    style={{
                      background: 'rgba(255,255,255,0.015)',
                      border: quantityError ? '1px solid rgba(239,68,68,0.5)' : '1px solid rgba(201,168,76,0.15)',
                      letterSpacing: '0.08em',
                    }} />
                </div>
                <div className="flex rounded-xl overflow-hidden" style={{ border: '1px solid rgba(201,168,76,0.15)' }}>
                  {UNITS.map((u) => (
                    <button key={u.value} type="button" onClick={() => setUnit(u.value)}
                      className="px-5 py-4 text-xs font-semibold transition-all text-center"
                      style={{
                        background: unit === u.value ? 'rgba(201,168,76,0.12)' : 'transparent',
                        color: unit === u.value ? '#c9a84c' : '#6b6040',
                      }}>
                      <span className="block text-sm">{u.label}</span>
                      <span className="text-[9px] opacity-50">{u.sublabel}</span>
                    </button>
                  ))}
                </div>
              </div>
              {quantityError && <p className="text-red-400 text-xs mt-2 ml-1">{quantityError}</p>}
            </div>

            {/* ─── BEAUTIFUL PRICE DISPLAY ──────────────────── */}
            {calculatedPrice && !quantityError && (
              <div className="rounded-2xl overflow-hidden"
                style={{ border: `1px solid ${accentColor}30`, boxShadow: `0 8px 40px ${accentColor}10` }}>
                
                {/* Price Header */}
                <div className="px-5 py-3 flex items-center gap-2"
                  style={{ background: `${accentColor}10`, borderBottom: `1px solid ${accentColor}20` }}>
                  <HiOutlineCurrencyDollar className="w-4 h-4" style={{ color: accentColor }} />
                  <span className="text-xs font-bold uppercase tracking-widest" style={{ color: accentColor }}>
                    Estimated Price Breakdown
                  </span>
                </div>

                {/* Price Details */}
                <div className="p-5 space-y-3" style={{ background: 'rgba(0,0,0,0.2)' }}>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-[#6b6040]">Market Rate</span>
                    <span className="text-sm font-mono font-semibold text-white">
                      PKR {calculatedPrice.pricePerTola.toLocaleString('en-PK', { minimumFractionDigits: 2 })} <span className="text-[10px] text-[#4a3e20]">/tola</span>
                    </span>
                  </div>
                  
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-[#6b6040]">Quantity</span>
                    <div className="text-right">
                      <span className="text-sm font-mono font-semibold text-white">{quantity} {unit}</span>
                      <span className="text-[10px] text-[#4a3e20] block">
                        = {calculatedPrice.qtyInTola.toFixed(4)} tola
                      </span>
                    </div>
                  </div>

                  {/* Divider */}
                  <div className="relative py-1">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t" style={{ borderColor: `${accentColor}15` }} />
                    </div>
                  </div>

                  {/* Total - Beautiful Design */}
                  <div className="rounded-xl p-4 text-center"
                    style={{
                      background: `linear-gradient(135deg, ${accentColor}15, ${accentColor}05)`,
                      border: `1px solid ${accentColor}25`,
                    }}>
                    <p className="text-[10px] font-bold uppercase tracking-widest mb-1" style={{ color: accentColor }}>
                      Estimated Total Amount
                    </p>
                    <p className="text-4xl font-black tracking-tight" 
                      style={{ 
                        fontFamily: '"Playfair Display", serif',
                        color: accentColor,
                        textShadow: `0 2px 10px ${accentColor}30`,
                      }}>
                      PKR {calculatedPrice.total.toLocaleString('en-PK', { minimumFractionDigits: 2 })}
                    </p>
                    <p className="text-[10px] mt-2" style={{ color: `${accentColor}80` }}>
                      * Final price will be determined at the time of payment
                    </p>
                  </div>

                  {/* Quantity equivalents */}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div className="text-center p-2 rounded-lg" style={{ background: 'rgba(255,255,255,0.02)' }}>
                      <p className="text-[9px] text-[#4a3e20] uppercase tracking-wider">In Grams</p>
                      <p className="text-xs font-mono font-bold text-[#6b6040]">{calculatedPrice.qtyInGram.toFixed(2)}g</p>
                    </div>
                    <div className="text-center p-2 rounded-lg" style={{ background: 'rgba(255,255,255,0.02)' }}>
                      <p className="text-[9px] text-[#4a3e20] uppercase tracking-wider">Per Gram Rate</p>
                      <p className="text-xs font-mono font-bold text-[#6b6040]">
                        PKR {Math.round(calculatedPrice.pricePerTola / 11.6638 * 100) / 100}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Payment Method */}
            <div>
              <label className="text-[10px] font-bold uppercase tracking-widest text-[#4a3e20] mb-3 block">Payment Method</label>
              <div className="grid grid-cols-3 gap-3">
                {PAYMENT_METHODS.map(({ value, label, icon }) => (
                  <button key={value} type="button" onClick={() => setPaymentMethod(value)}
                    className="p-4 rounded-xl text-center transition-all duration-200 hover:scale-[1.02]"
                    style={{
                      background: paymentMethod === value ? accentLight : 'rgba(255,255,255,0.015)',
                      border: paymentMethod === value ? `1px solid ${accentColor}30` : '1px solid rgba(201,168,76,0.1)',
                    }}>
                    <span className="text-xl block mb-1">{icon}</span>
                    <span className="text-[10px] font-semibold text-white">{label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="text-[10px] font-bold uppercase tracking-widest text-[#4a3e20] mb-2 block">Notes (Optional)</label>
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)}
                placeholder="Any special instructions..."
                rows={3}
                className="w-full px-4 py-3.5 rounded-xl text-white text-sm resize-none transition-all placeholder:text-[#4a3e20]"
                style={{ background: 'rgba(255,255,255,0.015)', border: '1px solid rgba(201,168,76,0.12)' }} />
            </div>
          </div>

          {/* Submit Button */}
          <button type="submit" disabled={!calculatedPrice || submitting || !!quantityError}
            className="w-full py-5 rounded-2xl font-bold text-lg transition-all duration-300 disabled:opacity-40 disabled:cursor-not-allowed hover:scale-[1.01] active:scale-[0.99] flex items-center justify-center gap-3"
            style={{
              background: calculatedPrice && !quantityError
                ? `linear-gradient(135deg, ${accentColor}, ${isBuy ? '#4a8a7c' : '#8b6914'})`
                : 'rgba(201,168,76,0.1)',
              color: calculatedPrice && !quantityError ? '#0a0804' : '#4a3e20',
              boxShadow: calculatedPrice && !quantityError ? `0 8px 40px ${accentColor}30` : 'none',
              fontFamily: '"Playfair Display", serif',
              letterSpacing: '0.05em',
            }}>
            <HiOutlineShieldCheck className="w-6 h-6" />
            {submitting ? 'Sending Request...' : `Submit ${isBuy ? 'Buy' : 'Sell'} Request to ${shop?.shopName}`}
          </button>

          <p className="text-center text-[10px] text-[#4a3e20] pb-4">
            By submitting, you agree that prices are locked at time of payment. If payment is not received promptly, 
            current market price applies at time of visit.
          </p>
        </form>
      </div>

      <Footer />
    </div>
  );
}