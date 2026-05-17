import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { publicAPI } from '../../services/publicApi';
import { useAuth } from '../../contexts/AuthContext';
import PrivacyAgreementModal from '../../components/HomePage/PrivacyAgreementModal';

// ─── helpers ──────────────────────────────────────────────────────────────────
const fmt = (n) =>
  n != null ? Number(n).toLocaleString('en-PK', { maximumFractionDigits: 0 }) : '—';

const CURRENCY_ORDER = ['USD', 'SAR', 'AED', 'GBP', 'EUR'];
const CURRENCY_FLAGS = { USD: '🇺🇸', SAR: '🇸🇦', AED: '🇦🇪', GBP: '🇬🇧', EUR: '🇪🇺' };
const CURRENCY_NAMES = { USD: 'US Dollar', SAR: 'Saudi Riyal', AED: 'UAE Dirham', GBP: 'British Pound', EUR: 'Euro' };

// ─── sub-components ───────────────────────────────────────────────────────────

const PriceRow = ({ label, sell, buy }) => (
  <div
    className="grid gap-3 items-center py-3 px-4 rounded-xl"
    style={{
      gridTemplateColumns: '1fr 1fr 1fr',
      background: 'rgba(255,255,255,0.02)',
      border: '1px solid rgba(201,168,76,0.08)',
    }}
  >
    <p className="text-sm font-semibold" style={{ color: '#8b7340' }}>{label}</p>
    <div className="text-center">
      <p className="text-xs mb-0.5 font-medium" style={{ color: 'rgba(201,168,76,0.5)' }}>Sell</p>
      <p className="font-mono font-bold text-sm" style={{ color: '#c9a84c' }}>{sell}</p>
    </div>
    <div className="text-center">
      <p className="text-xs mb-0.5 font-medium" style={{ color: 'rgba(106,171,156,0.5)' }}>Buy</p>
      <p className="font-mono font-bold text-sm" style={{ color: '#6aab9c' }}>{buy}</p>
    </div>
  </div>
);

const ImageLightbox = ({ images, initialIndex, onClose }) => {
  const [idx, setIdx] = useState(initialIndex);
  const total = images.length;

  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setIdx((i) => (i + 1) % total);
      if (e.key === 'ArrowLeft') setIdx((i) => (i - 1 + total) % total);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [total, onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: 'rgba(0,0,0,0.95)' }}
      onClick={onClose}
    >
      <button
        onClick={onClose}
        className="absolute top-4 right-4 text-white/70 hover:text-white text-4xl leading-none transition-colors"
      >
        ×
      </button>
      {total > 1 && (
        <>
          <button
            onClick={(e) => { e.stopPropagation(); setIdx((i) => (i - 1 + total) % total); }}
            className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full flex items-center justify-center text-white text-xl transition-all"
            style={{ background: 'rgba(201,168,76,0.15)', border: '1px solid rgba(201,168,76,0.3)' }}
          >
            ‹
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); setIdx((i) => (i + 1) % total); }}
            className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full flex items-center justify-center text-white text-xl transition-all"
            style={{ background: 'rgba(201,168,76,0.15)', border: '1px solid rgba(201,168,76,0.3)' }}
          >
            ›
          </button>
        </>
      )}
      <img
        src={images[idx]?.imageUrl || images[idx]?.url || images[idx]}
        alt={images[idx]?.caption || `Image ${idx + 1}`}
        className="max-h-[85vh] max-w-[90vw] object-contain rounded-lg"
        onClick={(e) => e.stopPropagation()}
      />
      {total > 1 && (
        <p className="absolute bottom-4 left-1/2 -translate-x-1/2 text-white/50 text-sm">
          {idx + 1} / {total}
        </p>
      )}
    </div>
  );
};

// ─── Main Page ────────────────────────────────────────────────────────────────

const ShopDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, token } = useAuth();
  
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lightboxIndex, setLightboxIndex] = useState(null);
  
  // Order flow state
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [selectedOrderType, setSelectedOrderType] = useState('buy');

  useEffect(() => { window.scrollTo(0, 0); }, []);

  const fetchShop = useCallback(async () => {
    try {
      setLoading(true);
      const res = await publicAPI.getShopDetail(id);
      setData(res.data);
      setError(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load shop details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchShop(); }, [fetchShop]);

  // Handle Buy/Sell button click
  const handleBuySellClick = (type) => {
    if (!token || !user) {
      navigate('/login', { state: { from: `/shop/${id}` } });
      return;
    }
    setSelectedOrderType(type);
    setShowPrivacy(true);
  };

  // Handle privacy agreement acceptance - navigate to full page order form
  const handlePrivacyAccept = () => {
    setShowPrivacy(false);
    navigate(`/shop/${id}/order?type=${selectedOrderType}`);
  };

  // Check if current user is viewing their own shop
  const isOwnShop = user && (
    user.id === id || 
    user._id === id
  );

  // ── Loading skeleton ────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="bg-[#0a0804] min-h-screen" style={{ fontFamily: '"Playfair Display", Georgia, serif' }}>
        <style>{`@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700;900&display=swap');`}</style>
        <div className="h-14 border-b border-[#c9a84c]/10" style={{ background: 'rgba(10,8,4,0.95)' }} />
        <div className="max-w-4xl mx-auto px-4 py-10 space-y-6 animate-pulse">
          <div className="flex gap-5 items-center">
            <div className="w-24 h-24 rounded-2xl bg-[#1a1508]" />
            <div className="flex-1 space-y-3">
              <div className="h-7 w-48 rounded bg-[#1a1508]" />
              <div className="h-4 w-32 rounded bg-[#1a1508]" />
            </div>
          </div>
          <div className="space-y-2">
            {[1,2,3].map(i => <div key={i} className="h-14 rounded-xl bg-[#1a1508]" />)}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-[#0a0804] min-h-screen flex flex-col items-center justify-center px-6 text-center">
        <style>{`@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;900&display=swap');`}</style>
        <p className="text-5xl mb-5">⚠️</p>
        <h2 className="text-2xl font-bold text-white mb-3" style={{ fontFamily: '"Playfair Display", serif' }}>
          Shop Not Found
        </h2>
        <p className="text-[#6b6040] mb-6 max-w-sm">{error}</p>
        <button
          onClick={() => navigate(-1)}
          className="px-6 py-3 rounded-xl font-semibold text-[#0a0804] transition-all hover:opacity-90"
          style={{ background: 'linear-gradient(135deg, #c9a84c, #8b6914)', fontFamily: 'sans-serif' }}
        >
          ← Go Back
        </button>
      </div>
    );
  }

  const { shop, pictures = [], marketPrices } = data;
  const availableCurrencies = CURRENCY_ORDER.filter((c) => shop?.currencies?.[c]);

  return (
    <div className="bg-[#0a0804] min-h-screen text-white">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700;900&display=swap');
        .serif { font-family: "Playfair Display", Georgia, serif; }
        .mono  { font-family: ui-monospace, "Cascadia Code", monospace; }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(16px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .fade-up { animation: fadeUp 0.5s ease both; }
      `}</style>

      {/* Top nav bar */}
      <div
        className="sticky top-0 z-40 flex items-center gap-4 px-4 sm:px-6 h-14 border-b border-[#c9a84c]/10"
        style={{ background: 'rgba(10,8,4,0.97)', backdropFilter: 'blur(12px)' }}
      >
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-sm font-medium transition-colors hover:text-[#c9a84c]"
          style={{ color: '#6b6040', fontFamily: 'sans-serif' }}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back
        </button>
        <div className="flex-1 h-px bg-[#c9a84c]/10" />
        <span className="text-xs tracking-widest uppercase font-medium" style={{ color: '#4a3e20', fontFamily: 'sans-serif' }}>
          Shop Detail
        </span>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8">

        {/* Shop Header card */}
        <div
          className="relative rounded-2xl overflow-hidden fade-up"
          style={{
            background: 'linear-gradient(145deg, #0e0b06, #080603)',
            border: '1px solid rgba(201,168,76,0.18)',
            boxShadow: '0 8px 40px rgba(0,0,0,0.6)',
            animationDelay: '0ms',
          }}
        >
          <div
            className="absolute top-0 left-0 right-0 h-px"
            style={{ background: 'linear-gradient(to right, transparent, #c9a84c 30%, #c9a84c 70%, transparent)' }}
          />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{ background: 'radial-gradient(ellipse at 30% 0%, rgba(201,168,76,0.06) 0%, transparent 60%)' }}
          />

          <div className="relative p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row gap-5 sm:gap-6 items-start">
              {/* Logo */}
              <div className="shrink-0">
                {shop.shopLogo ? (
                  <img
                    src={shop.shopLogo}
                    alt={shop.shopName}
                    className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover"
                    style={{ border: '2px solid rgba(201,168,76,0.25)' }}
                  />
                ) : (
                  <div
                    className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl flex items-center justify-center text-4xl font-black"
                    style={{
                      background: 'linear-gradient(135deg, rgba(201,168,76,0.15), rgba(201,168,76,0.05))',
                      border: '2px solid rgba(201,168,76,0.2)',
                      color: '#c9a84c',
                      fontFamily: '"Playfair Display", serif',
                    }}
                  >
                    {shop.shopName?.charAt(0) || 'G'}
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="serif text-2xl sm:text-3xl font-black text-white leading-tight">
                    {shop.shopName}
                  </h1>
                  <span
                    className="inline-flex items-center gap-1 text-[10px] px-2 py-1 rounded-full font-medium tracking-wide shrink-0"
                    style={{
                      background: 'rgba(201,168,76,0.1)',
                      color: '#c9a84c',
                      border: '1px solid rgba(201,168,76,0.2)',
                      fontFamily: 'sans-serif',
                    }}
                  >
                    ✓ Verified
                  </span>
                  {isOwnShop && (
                    <span
                      className="inline-flex items-center gap-1 text-[10px] px-2 py-1 rounded-full font-medium tracking-wide shrink-0"
                      style={{
                        background: 'rgba(106,171,156,0.1)',
                        color: '#6aab9c',
                        border: '1px solid rgba(106,171,156,0.2)',
                        fontFamily: 'sans-serif',
                      }}
                    >
                      Your Shop
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm" style={{ fontFamily: 'sans-serif' }}>
                  {shop.city && (
                    <span className="flex items-center gap-1.5" style={{ color: '#6b6040' }}>
                      <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                          d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      {shop.city}
                    </span>
                  )}
                  {shop.address && (
                    <span className="flex items-center gap-1.5" style={{ color: '#6b6040' }}>
                      <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                          d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                      </svg>
                      {shop.address}
                    </span>
                  )}
                </div>

                {/* Contact info + Buy/Sell Buttons */}
                <div className="space-y-3 pt-1" style={{ fontFamily: 'sans-serif' }}>
                  {/* Buy/Sell Buttons */}
                  {!isOwnShop && (
                    <div className="flex gap-3">
                      <button
                        onClick={() => handleBuySellClick('buy')}
                        className="flex-1 py-2.5 rounded-xl font-bold text-sm transition-all hover:scale-[1.02] active:scale-95"
                        style={{
                          background: 'linear-gradient(135deg, #6aab9c, #4a8a7c)',
                          color: '#fff',
                          boxShadow: '0 4px 15px rgba(106,171,156,0.3)',
                        }}
                      >
                        I Want to Buy
                      </button>
                      <button
                        onClick={() => handleBuySellClick('sell')}
                        className="flex-1 py-2.5 rounded-xl font-bold text-sm transition-all hover:scale-[1.02] active:scale-95"
                        style={{
                          background: 'linear-gradient(135deg, #c9a84c, #8b6914)',
                          color: '#0a0804',
                          boxShadow: '0 4px 15px rgba(201,168,76,0.3)',
                        }}
                      >
                        I Want to Sell
                      </button>
                    </div>
                  )}

                  {isOwnShop && (
                    <div className="py-2 px-4 rounded-xl text-sm text-[#6b6040] text-center"
                      style={{ background: 'rgba(106,171,156,0.05)', border: '1px solid rgba(106,171,156,0.1)' }}>
                      This is your own shop. You cannot buy from or sell to yourself.
                    </div>
                  )}

                  {/* WhatsApp row */}
                  {shop.whatsappNumber && (
                    <div className="flex items-center gap-3">
                      <a
                        href={shop.whatsappLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all hover:opacity-90 active:scale-95 shrink-0"
                        style={{ background: 'linear-gradient(135deg, #25d366, #128c7e)', color: '#fff' }}
                      >
                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                        </svg>
                        WhatsApp
                      </a>
                      <span className="text-sm font-mono" style={{ color: '#8b7340' }}>
                        {shop.whatsappNumber}
                      </span>
                    </div>
                  )}
                  {/* Phone row */}
                  {shop.phoneNumber && (
                    <div className="flex items-center gap-3">
                      <a
                        href={`tel:${shop.phoneNumber}`}
                        className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all hover:opacity-90 active:scale-95 shrink-0"
                        style={{
                          border: '1px solid rgba(201,168,76,0.3)',
                          color: '#c9a84c',
                          background: 'rgba(201,168,76,0.07)',
                        }}
                      >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                            d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 7V5z" />
                        </svg>
                        Call
                      </a>
                      <span className="text-sm font-mono" style={{ color: '#8b7340' }}>
                        {shop.phoneNumber}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Live Price Rates */}
        <section
          className="rounded-2xl overflow-hidden fade-up"
          style={{
            background: 'linear-gradient(145deg, #0e0b06, #080603)',
            border: '1px solid rgba(201,168,76,0.15)',
            animationDelay: '80ms',
          }}
        >
          <div className="px-6 pt-6 pb-4 border-b border-[#c9a84c]/10">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center text-base"
                style={{ background: 'rgba(201,168,76,0.1)', border: '1px solid rgba(201,168,76,0.2)' }}>
                📊
              </div>
              <div>
                <h2 className="serif text-lg font-bold text-white">Live Price Rates</h2>
                <p className="text-xs mt-0.5" style={{ color: '#4a3e20', fontFamily: 'sans-serif' }}>
                  Per tola (11.66g) — updated live
                </p>
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-6 space-y-2">
            <div className="grid gap-3 px-4 pb-1" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
              <div />
              <p className="text-[10px] text-center font-bold uppercase tracking-widest" style={{ color: 'rgba(201,168,76,0.5)', fontFamily: 'sans-serif' }}>Sell</p>
              <p className="text-[10px] text-center font-bold uppercase tracking-widest" style={{ color: 'rgba(106,171,156,0.5)', fontFamily: 'sans-serif' }}>Buy</p>
            </div>

            <PriceRow label="24K Gold" sell={`PKR ${fmt(shop.prices?.sell_24k)}`} buy={`PKR ${fmt(shop.prices?.buy_24k)}`} />
            <PriceRow label="23.85K Gold" sell={`PKR ${fmt(shop.prices?.sell_2385k)}`} buy={`PKR ${fmt(shop.prices?.buy_2385k)}`} />
            <PriceRow label="Silver 999" sell={`PKR ${fmt(shop.prices?.sell_silver)}`} buy={`PKR ${fmt(shop.prices?.buy_silver)}`} />
          </div>

          {marketPrices && (
            <div className="mx-4 sm:mx-6 mb-4 sm:mb-6 p-4 rounded-xl grid grid-cols-2 sm:grid-cols-4 gap-3"
              style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)', fontFamily: 'sans-serif' }}>
              {[
                { label: 'Gold / oz', value: `$${Number(marketPrices.gold?.per_oz_USD).toFixed(2)}` },
                { label: '24K / tola', value: `PKR ${fmt(marketPrices.gold?.per_tola_PKR_24k)}` },
                { label: '23.85K / tola', value: `PKR ${fmt(marketPrices.gold?.per_tola_PKR_2385k)}` },
                { label: 'Silver / tola', value: `PKR ${fmt(marketPrices.silver?.per_tola_PKR)}` },
              ].map(({ label, value }) => (
                <div key={label} className="text-center">
                  <p className="text-[10px] uppercase tracking-wider mb-1" style={{ color: '#4a3e20' }}>{label}</p>
                  <p className="text-xs font-mono font-bold" style={{ color: '#8b7340' }}>{value}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Currency Rates */}
        {availableCurrencies.length > 0 && (
          <section className="rounded-2xl overflow-hidden fade-up"
            style={{ background: 'linear-gradient(145deg, #060d0c, #040a09)', border: '1px solid rgba(106,171,156,0.15)', animationDelay: '140ms' }}>
            <div className="px-6 pt-6 pb-4 border-b border-[#6aab9c]/10">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center text-base"
                  style={{ background: 'rgba(106,171,156,0.1)', border: '1px solid rgba(106,171,156,0.2)' }}>💱</div>
                <div>
                  <h2 className="serif text-lg font-bold text-white">Currency Exchange Rates</h2>
                  <p className="text-xs mt-0.5" style={{ color: '#2a4a44', fontFamily: 'sans-serif' }}>This shop's rates</p>
                </div>
              </div>
            </div>
            <div className="p-4 sm:p-6 space-y-2">
              <div className="grid gap-3 px-4 pb-1" style={{ gridTemplateColumns: '1.5fr 1fr 1fr 1fr' }}>
                <div />
                <p className="text-[10px] text-center font-bold uppercase tracking-widest" style={{ color: 'rgba(201,168,76,0.5)', fontFamily: 'sans-serif' }}>Sell</p>
                <p className="text-[10px] text-center font-bold uppercase tracking-widest" style={{ color: 'rgba(106,171,156,0.5)', fontFamily: 'sans-serif' }}>Buy</p>
                <p className="text-[10px] text-center font-bold uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.2)', fontFamily: 'sans-serif' }}>Live</p>
              </div>
              {availableCurrencies.map((code, i) => {
                const info = shop.currencies[code];
                return (
                  <div key={code} className="grid gap-3 items-center py-3 px-4 rounded-xl"
                    style={{ gridTemplateColumns: '1.5fr 1fr 1fr 1fr', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(106,171,156,0.07)', animationDelay: `${(i + 5) * 40}ms` }}>
                    <div className="flex items-center gap-2" style={{ fontFamily: 'sans-serif' }}>
                      <span className="text-lg leading-none">{CURRENCY_FLAGS[code]}</span>
                      <div>
                        <p className="text-sm font-bold" style={{ color: '#8b7340' }}>{code}</p>
                        <p className="text-[10px]" style={{ color: '#3a3020' }}>{CURRENCY_NAMES[code]}</p>
                      </div>
                    </div>
                    <p className="mono text-sm font-bold text-center" style={{ color: '#c9a84c' }}>{info?.sellRate != null ? Number(info.sellRate).toFixed(2) : '—'}</p>
                    <p className="mono text-sm font-bold text-center" style={{ color: '#6aab9c' }}>{info?.buyRate != null ? Number(info.buyRate).toFixed(2) : '—'}</p>
                    <p className="mono text-xs text-center" style={{ color: '#3a3a3a' }}>{info?.rate != null ? Number(info.rate).toFixed(2) : '—'}</p>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Shop Gallery */}
        {pictures.length > 0 && (
          <section className="rounded-2xl overflow-hidden fade-up"
            style={{ background: 'linear-gradient(145deg, #0e0b06, #080603)', border: '1px solid rgba(201,168,76,0.12)', animationDelay: '200ms' }}>
            <div className="px-6 pt-6 pb-4 border-b border-[#c9a84c]/10">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center text-base"
                  style={{ background: 'rgba(201,168,76,0.1)', border: '1px solid rgba(201,168,76,0.2)' }}>🖼️</div>
                <div>
                  <h2 className="serif text-lg font-bold text-white">Shop Gallery</h2>
                  <p className="text-xs mt-0.5" style={{ color: '#4a3e20', fontFamily: 'sans-serif' }}>{pictures.length} image{pictures.length !== 1 ? 's' : ''}</p>
                </div>
              </div>
            </div>
            <div className="p-4 sm:p-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {pictures.map((pic, i) => {
                  const src = pic.imageUrl || pic.url || pic;
                  const caption = pic.caption || pic.title || null;
                  return (
                    <button key={pic._id || i} onClick={() => setLightboxIndex(i)}
                      className="group relative aspect-square rounded-xl overflow-hidden transition-all duration-300 hover:scale-[1.02] hover:shadow-2xl"
                      style={{ border: '1px solid rgba(201,168,76,0.1)', animationDelay: `${(i + 6) * 50}ms` }}>
                      <img src={src} alt={caption || `Shop image ${i + 1}`} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" loading="lazy" />
                      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end"
                        style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.7) 0%, transparent 60%)' }}>
                        <div className="p-3 w-full">
                          {caption && <p className="text-white text-xs font-medium truncate" style={{ fontFamily: 'sans-serif' }}>{caption}</p>}
                          <p className="text-white/60 text-[10px]" style={{ fontFamily: 'sans-serif' }}>Click to enlarge</p>
                        </div>
                      </div>
                      <div className="absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                        style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}>
                        <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                        </svg>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Policy notice */}
        <div className="rounded-xl p-4 text-center fade-up"
          style={{ background: 'rgba(201,168,76,0.04)', border: '1px solid rgba(201,168,76,0.1)', animationDelay: '260ms' }}>
          <p className="text-xs leading-relaxed" style={{ color: '#4a3e20', fontFamily: 'sans-serif' }}>
            ⚖️ Price locked at time of payment. If payment is not received promptly, current market price applies at time of visit.
          </p>
        </div>
      </div>

      {/* Lightbox */}
      {lightboxIndex !== null && (
        <ImageLightbox images={pictures} initialIndex={lightboxIndex} onClose={() => setLightboxIndex(null)} />
      )}

      {/* Privacy Agreement Modal */}
      <PrivacyAgreementModal
        open={showPrivacy}
        onAccept={handlePrivacyAccept}
        onCancel={() => setShowPrivacy(false)}
        shopName={shop?.shopName}
      />
    </div>
  );
};

export default ShopDetailPage;