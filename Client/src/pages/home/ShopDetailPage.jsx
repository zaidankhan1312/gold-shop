// pages/home/ShopDetailPage.jsx
// Flow: View shop → Send buy/sell request → Admin approves → Place order form
import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { getShopById, placeOrder } from '../../services/customerApi';

// ── helpers ───────────────────────────────────────────────
const fmt = (n) =>
  n != null ? `PKR ${Number(n).toLocaleString('en-PK', { maximumFractionDigits: 0 })}` : '—';

// ── sub-components ────────────────────────────────────────
const GoldNoise = () => (
  <div className="fixed inset-0 pointer-events-none z-0 opacity-[0.015]"
    style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")` }} />
);

const inputClass = 'w-full px-4 py-3 rounded-lg text-sm text-white placeholder-[#3d3220] outline-none transition-all duration-200 focus:ring-1 focus:ring-[#c9a84c]/50';
const inputStyle = { background: 'rgba(201,168,76,0.05)', border: '1px solid rgba(201,168,76,0.15)' };

// ── Request Form (send buy/sell request to admin) ─────────
function RequestForm({ shop, onSuccess, onCancel }) {
  const [orderType, setOrderType] = useState('buy');
  const [metalType, setMetalType] = useState('gold');
  const [carat, setCarat] = useState('24k');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('tola');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const pricePerTola = metalType === 'gold'
    ? (carat === '24k' ? shop.prices?.gold_24k?.finalPrice : shop.prices?.gold_2385k?.finalPrice)
    : null;

  const estimatedTotal = quantity && pricePerTola
    ? (() => {
        const q = Number(quantity);
        const inTola = unit === 'tola' ? q : unit === 'gram' ? q / 11.664 : q / 373.242;
        return Math.round(inTola * pricePerTola);
      })()
    : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!quantity || Number(quantity) <= 0) return setError('Please enter a valid quantity');
    setLoading(true);
    setError('');
    try {
      const res = await customerAPI.placeOrder({
        adminId: shop.id,
        orderType,
        metalType,
        carat: metalType === 'gold' ? carat : 'silver',
        quantity: Number(quantity),
        unit,
        paymentMethod: 'cash',
        notes: notes.trim() || undefined,
      });
      onSuccess(res.data.order);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send request. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const Tab = ({ val, label, active, onClick }) => (
    <button type="button" onClick={onClick}
      className="flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200"
      style={active
        ? { background: 'linear-gradient(135deg, #c9a84c, #8b6914)', color: '#0a0804' }
        : { color: '#6b6040', background: 'transparent' }}>
      {label}
    </button>
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="p-3 rounded-lg text-red-400 text-sm"
          style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}>
          {error}
        </div>
      )}

      {/* Buy / Sell */}
      <div>
        <p className="text-[10px] uppercase tracking-widest text-[#6b6040] font-semibold mb-2">I want to</p>
        <div className="flex gap-1 p-1 rounded-xl" style={{ background: 'rgba(201,168,76,0.06)', border: '1px solid rgba(201,168,76,0.12)' }}>
          <Tab val="buy" label="🛒 Buy" active={orderType === 'buy'} onClick={() => setOrderType('buy')} />
          <Tab val="sell" label="💰 Sell" active={orderType === 'sell'} onClick={() => setOrderType('sell')} />
        </div>
      </div>

      {/* Metal */}
      <div>
        <p className="text-[10px] uppercase tracking-widest text-[#6b6040] font-semibold mb-2">Metal</p>
        <div className="flex gap-1 p-1 rounded-xl" style={{ background: 'rgba(201,168,76,0.06)', border: '1px solid rgba(201,168,76,0.12)' }}>
          <Tab val="gold" label="Gold" active={metalType === 'gold'} onClick={() => setMetalType('gold')} />
          <Tab val="silver" label="Silver" active={metalType === 'silver'} onClick={() => setMetalType('silver')} />
        </div>
      </div>

      {/* Carat (gold only) */}
      {metalType === 'gold' && (
        <div>
          <p className="text-[10px] uppercase tracking-widest text-[#6b6040] font-semibold mb-2">Purity</p>
          <div className="flex gap-1 p-1 rounded-xl" style={{ background: 'rgba(201,168,76,0.06)', border: '1px solid rgba(201,168,76,0.12)' }}>
            <Tab val="24k" label="24K" active={carat === '24k'} onClick={() => setCarat('24k')} />
            <Tab val="2385k" label="23.85K" active={carat === '2385k'} onClick={() => setCarat('2385k')} />
          </div>
        </div>
      )}

      {/* Quantity + Unit */}
      <div>
        <p className="text-[10px] uppercase tracking-widest text-[#6b6040] font-semibold mb-2">Quantity</p>
        <div className="flex gap-2">
          <input
            type="number"
            min="0.001"
            step="0.001"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            placeholder="0.00"
            className={inputClass + ' flex-1'}
            style={inputStyle}
          />
          <select value={unit} onChange={(e) => setUnit(e.target.value)}
            className={inputClass}
            style={{ ...inputStyle, width: '110px', flexShrink: 0, appearance: 'none', backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%236b6040'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'/%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center', backgroundSize: '14px', paddingRight: '28px' }}>
            <option value="tola" style={{ background: '#0e0b06' }}>Tola</option>
            <option value="gram" style={{ background: '#0e0b06' }}>Gram</option>
            <option value="ounce" style={{ background: '#0e0b06' }}>Ounce</option>
          </select>
        </div>
      </div>

      {/* Estimated price */}
      {estimatedTotal && (
        <div className="p-3 rounded-xl" style={{ background: 'rgba(201,168,76,0.06)', border: '1px solid rgba(201,168,76,0.15)' }}>
          <div className="flex justify-between items-center">
            <span className="text-[#6b6040] text-xs">Estimated {orderType === 'buy' ? 'Cost' : 'Value'}</span>
            <span className="text-[#c9a84c] font-mono font-bold text-lg">{fmt(estimatedTotal)}</span>
          </div>
          <p className="text-[#3d3220] text-[10px] mt-1">
            Based on {fmt(pricePerTola)} / tola · Final price confirmed by shop
          </p>
        </div>
      )}

      {/* Notes */}
      <div>
        <p className="text-[10px] uppercase tracking-widest text-[#6b6040] font-semibold mb-2">Notes (optional)</p>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)}
          placeholder="Any special requirements or questions..."
          rows={2}
          className={inputClass + ' resize-none'}
          style={inputStyle} />
      </div>

      {/* Buttons */}
      <div className="flex gap-3 pt-1">
        <button type="button" onClick={onCancel}
          className="flex-1 py-3 rounded-lg text-sm font-semibold transition-all hover:opacity-80"
          style={{ color: '#6b6040', border: '1px solid rgba(201,168,76,0.15)', background: 'transparent' }}>
          Cancel
        </button>
        <button type="submit" disabled={loading}
          className="flex-1 py-3 rounded-lg text-sm font-semibold transition-all duration-200 hover:opacity-90 active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2"
          style={{ background: 'linear-gradient(135deg, #c9a84c, #8b6914)', color: '#0a0804' }}>
          {loading ? (
            <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          ) : `Send ${orderType === 'buy' ? 'Buy' : 'Sell'} Request`}
        </button>
      </div>
    </form>
  );
}

// ── Order Submitted State ─────────────────────────────────
function OrderSubmitted({ order, isTrusted, onBack }) {
  return (
    <div className="text-center py-4">
      <div className="w-16 h-16 mx-auto mb-5 rounded-full flex items-center justify-center"
        style={{ background: 'linear-gradient(135deg, rgba(201,168,76,0.2), rgba(201,168,76,0.05))', border: '1px solid rgba(201,168,76,0.3)' }}>
        {isTrusted
          ? <span className="text-3xl">✅</span>
          : <svg className="w-7 h-7 text-[#c9a84c]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
        }
      </div>
      <h3 className="text-xl font-bold text-white mb-2" style={{ fontFamily: '"Playfair Display", serif' }}>
        {isTrusted ? 'Order Auto-Approved!' : 'Request Sent!'}
      </h3>
      <p className="text-[#6b6040] text-sm leading-relaxed mb-6">
        {isTrusted
          ? 'As a trusted customer your order has been automatically approved.'
          : 'Your request has been sent to the shop. You\'ll be notified once the admin approves it.'}
      </p>

      <div className="p-4 rounded-xl mb-6 text-left space-y-2"
        style={{ background: 'rgba(201,168,76,0.06)', border: '1px solid rgba(201,168,76,0.15)' }}>
        {[
          ['Order ID', `#${order.id?.slice(-8).toUpperCase()}`],
          ['Type', `${order.orderType?.toUpperCase()} ${order.metalType}`],
          ['Quantity', `${order.quantity} ${order.unit}`],
          ['Price / Tola', fmt(order.pricePerTola)],
          ['Total', fmt(order.totalAmount)],
          ['Status', order.status],
        ].map(([k, v]) => (
          <div key={k} className="flex justify-between">
            <span className="text-[#6b6040] text-xs">{k}</span>
            <span className="text-[#c9a84c] text-xs font-semibold capitalize">{v}</span>
          </div>
        ))}
      </div>

      <div className="flex gap-3">
        <Link to="/dashboard/orders"
          className="flex-1 py-3 rounded-lg text-sm font-semibold transition-all hover:opacity-90"
          style={{ background: 'linear-gradient(135deg, #c9a84c, #8b6914)', color: '#0a0804' }}>
          View My Orders
        </Link>
        <button onClick={onBack}
          className="flex-1 py-3 rounded-lg text-sm font-semibold transition-all hover:opacity-80"
          style={{ color: '#6b6040', border: '1px solid rgba(201,168,76,0.15)', background: 'transparent' }}>
          Back to Shop
        </button>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────
export default function ShopDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [shop, setShop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Panel state: null | 'request' | 'submitted'
  const [panel, setPanel] = useState(null);
  const [submittedOrder, setSubmittedOrder] = useState(null);

  const fetchShop = useCallback(async () => {
    try {
      setLoading(true);
      const res = await customerAPI.getShopById(id);
      setShop(res.data.shop);
    } catch (err) {
      setError(err.response?.data?.message || 'Shop not found');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchShop(); }, [fetchShop]);

  const handleOrderSuccess = (order) => {
    setSubmittedOrder(order);
    setPanel('submitted');
  };

  // ── Loading ───────────────────────────────────────────────
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: '#080503' }}>
      <div className="w-8 h-8 border-2 border-[#c9a84c]/30 border-t-[#c9a84c] rounded-full animate-spin" />
    </div>
  );

  if (error) return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{ background: '#080503' }}>
      <div className="text-center">
        <p className="text-4xl mb-4">⚠️</p>
        <p className="text-white text-lg mb-2">Shop not found</p>
        <p className="text-[#6b6040] text-sm mb-6">{error}</p>
        <button onClick={() => navigate(-1)} className="text-[#c9a84c] text-sm hover:underline">← Go Back</button>
      </div>
    </div>
  );

  const prices = shop?.prices || {};

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(160deg, #080503 0%, #0d0a05 50%, #080503 100%)' }}>
      <GoldNoise />
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;900&display=swap');`}</style>

      {/* Back nav */}
      <div className="relative z-10 px-4 sm:px-6 pt-5 pb-2">
        <button onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-[#6b6040] hover:text-[#c9a84c] text-sm transition-colors duration-200">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Back to Shops
        </button>
      </div>

      <div className="relative z-10 max-w-2xl mx-auto px-4 sm:px-6 pb-16 pt-4">

        {/* Shop Header Card */}
        <div className="rounded-2xl overflow-hidden mb-4"
          style={{ background: 'linear-gradient(145deg, #0e0b06, #080603)', border: '1px solid rgba(201,168,76,0.15)', boxShadow: '0 20px 60px rgba(0,0,0,0.6)' }}>
          <div className="h-px" style={{ background: 'linear-gradient(to right, transparent, #c9a84c 30%, #c9a84c 70%, transparent)' }} />
          <div className="p-6">
            {/* Identity */}
            <div className="flex items-start gap-4 mb-6">
              <div className="shrink-0">
                {shop.shopLogo ? (
                  <img src={shop.shopLogo} alt={shop.shopName}
                    className="w-16 h-16 rounded-xl object-cover border border-[#c9a84c]/20" />
                ) : (
                  <div className="w-16 h-16 rounded-xl flex items-center justify-center text-3xl font-black border border-[#c9a84c]/20"
                    style={{ background: 'linear-gradient(135deg, rgba(201,168,76,0.15), rgba(201,168,76,0.05))', color: '#c9a84c', fontFamily: '"Playfair Display", serif' }}>
                    {shop.shopName?.charAt(0)}
                  </div>
                )}
              </div>
              <div className="flex-1">
                <h1 className="text-2xl font-bold text-white mb-1" style={{ fontFamily: '"Playfair Display", serif' }}>
                  {shop.shopName}
                </h1>
                <div className="flex items-center gap-1.5 text-[#6b6040] text-xs mb-2">
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  {shop.city || shop.address || 'Pakistan'}
                </div>
                <span className="inline-flex items-center gap-1 text-[10px] px-2 py-1 rounded-full font-medium"
                  style={{ background: 'rgba(201,168,76,0.1)', color: '#c9a84c', border: '1px solid rgba(201,168,76,0.2)' }}>
                  ✓ Verified Shop
                </span>
              </div>
            </div>

            {/* Price Grid */}
            <div className="grid grid-cols-2 gap-3 mb-6">
              {[
                { label: '24K Gold / Tola', value: prices.gold_24k?.finalPrice, diff: prices.gold_24k?.diff },
                { label: '23.85K / Tola', value: prices.gold_2385k?.finalPrice, diff: prices.gold_2385k?.diff },
              ].map(({ label, value, diff }) => (
                <div key={label} className="p-4 rounded-xl"
                  style={{ background: 'rgba(201,168,76,0.04)', border: '1px solid rgba(201,168,76,0.1)' }}>
                  <p className="text-[10px] text-[#6b6040] uppercase tracking-wider mb-1">{label}</p>
                  <p className="font-mono font-bold text-base text-[#c9a84c]">{fmt(value)}</p>
                  {diff !== 0 && !isNaN(Number(diff)) && (
                    <p className={`text-[10px] mt-0.5 font-medium ${Number(diff) > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                      {Number(diff) > 0 ? `+${diff}` : diff} PKR
                    </p>
                  )}
                </div>
              ))}
            </div>

            {/* Contact */}
            <div className="flex gap-2">
              {shop.whatsappNumber && (
                <a href={`https://wa.me/${shop.whatsappNumber?.replace(/\D/g, '')}?text=Hello%2C+I'm+interested+in+buying%2Fselling+gold.`}
                  target="_blank" rel="noopener noreferrer"
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all hover:opacity-90"
                  style={{ background: 'linear-gradient(135deg, #25d366, #128c7e)', color: '#fff' }}>
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                  </svg>
                  WhatsApp
                </a>
              )}
              {shop.phoneNumber && (
                <a href={`tel:${shop.phoneNumber}`}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all hover:opacity-90"
                  style={{ border: '1px solid rgba(201,168,76,0.3)', color: '#c9a84c', background: 'rgba(201,168,76,0.06)' }}>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 7V5z" />
                  </svg>
                  Call
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Shop Pictures */}
        {shop.pictures?.length > 0 && (
          <div className="mb-4">
            <p className="text-[10px] uppercase tracking-widest text-[#6b6040] font-semibold mb-3">Gallery</p>
            <div className="grid grid-cols-3 gap-2">
              {shop.pictures.slice(0, 6).map((pic, i) => (
                <img key={i} src={pic.url || pic} alt="" className="w-full aspect-square object-cover rounded-xl border border-[#c9a84c]/10" />
              ))}
            </div>
          </div>
        )}

        {/* Action Panel */}
        <div className="rounded-2xl overflow-hidden"
          style={{ background: 'linear-gradient(145deg, #0e0b06, #080603)', border: '1px solid rgba(201,168,76,0.15)', boxShadow: '0 20px 60px rgba(0,0,0,0.6)' }}>
          <div className="h-px" style={{ background: 'linear-gradient(to right, transparent, #c9a84c 30%, #c9a84c 70%, transparent)' }} />
          <div className="p-6">

            {/* Not logged in */}
            {!isAuthenticated && (
              <div className="text-center py-4">
                <div className="text-4xl mb-4">🔒</div>
                <h3 className="text-lg font-bold text-white mb-2" style={{ fontFamily: '"Playfair Display", serif' }}>
                  Sign in to Place Orders
                </h3>
                <p className="text-[#6b6040] text-sm mb-6">
                  You need to be a registered and approved customer to send buy/sell requests.
                </p>
                <div className="flex gap-3">
                  <Link to="/login" className="flex-1 py-3 rounded-lg text-sm font-semibold transition-all hover:opacity-90 text-center"
                    style={{ background: 'linear-gradient(135deg, #c9a84c, #8b6914)', color: '#0a0804' }}>
                    Sign In
                  </Link>
                  <Link to="/register" className="flex-1 py-3 rounded-lg text-sm font-semibold transition-all hover:opacity-80 text-center"
                    style={{ color: '#c9a84c', border: '1px solid rgba(201,168,76,0.3)', background: 'transparent' }}>
                    Register
                  </Link>
                </div>
              </div>
            )}

            {/* Logged in, no panel open */}
            {isAuthenticated && !panel && (
              <div>
                <p className="text-[10px] uppercase tracking-widest text-[#6b6040] font-semibold mb-4">Place an Order</p>
                <p className="text-[#6b6040] text-sm mb-5">
                  Send a buy or sell request to this shop. The admin will review and approve it before your order is confirmed.
                </p>
                <button onClick={() => setPanel('request')}
                  className="w-full py-3.5 rounded-xl text-sm font-semibold transition-all duration-200 hover:opacity-90 active:scale-[0.98] flex items-center justify-center gap-2"
                  style={{ background: 'linear-gradient(135deg, #c9a84c, #8b6914)', color: '#0a0804' }}>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                  </svg>
                  Send Buy / Sell Request
                </button>
              </div>
            )}

            {/* Request form */}
            {isAuthenticated && panel === 'request' && (
              <div>
                <div className="flex items-center justify-between mb-5">
                  <h3 className="text-lg font-bold text-white" style={{ fontFamily: '"Playfair Display", serif' }}>
                    New Request
                  </h3>
                  <button onClick={() => setPanel(null)} className="text-[#6b6040] hover:text-[#c9a84c] transition-colors">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
                <RequestForm
                  shop={shop}
                  onSuccess={handleOrderSuccess}
                  onCancel={() => setPanel(null)}
                />
              </div>
            )}

            {/* Submitted */}
            {isAuthenticated && panel === 'submitted' && submittedOrder && (
              <OrderSubmitted
                order={submittedOrder}
                isTrusted={submittedOrder.status === 'approved'}
                onBack={() => { setPanel(null); setSubmittedOrder(null); }}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}