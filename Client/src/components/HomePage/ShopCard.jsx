// components/HomePage/ShopCard.jsx
import { useNavigate } from 'react-router-dom';

const CURRENCY_ORDER   = ['USD', 'SAR', 'AED', 'GBP', 'EUR'];
const CURRENCY_FLAGS   = { USD: '🇺🇸', SAR: '🇸🇦', AED: '🇦🇪', GBP: '🇬🇧', EUR: '🇪🇺' };

const ShopCard = ({ shop, currencies, index }) => {
  const navigate = useNavigate();
  const fmt = (n) =>
    n != null ? Number(n).toLocaleString('en-PK', { maximumFractionDigits: 0 }) : '—';

  const availableCurrencies = CURRENCY_ORDER.filter((c) => shop.currencies?.[c]);

  const handleCardClick = (e) => {
    // Don't navigate if they clicked a link/button (WhatsApp, Call)
    if (e.target.closest('a') || e.target.closest('button')) return;
    navigate(`/shop/${shop.id}`);
  };

  return (
    <div
      onClick={handleCardClick}
      className="group relative rounded-xl border border-[#c9a84c]/15 overflow-hidden transition-all duration-500 hover:border-[#c9a84c]/40 hover:-translate-y-1 hover:shadow-2xl cursor-pointer"
      style={{
        background: 'linear-gradient(145deg, #0e0b06 0%, #080603 100%)',
        boxShadow: '0 4px 20px rgba(0,0,0,0.5)',
        animationDelay: `${index * 80}ms`,
      }}
    >
      {/* Top shimmer on hover */}
      <div
        className="absolute top-0 left-0 right-0 h-px opacity-0 group-hover:opacity-100 transition-opacity duration-500"
        style={{ background: 'linear-gradient(to right, transparent, #c9a84c, transparent)' }}
      />
      <div
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
        style={{ background: 'radial-gradient(circle at 50% 0%, rgba(201,168,76,0.04) 0%, transparent 60%)' }}
      />

      <div className="relative p-5 sm:p-6 space-y-5">

        {/* ── Shop header ── */}
        <div className="flex items-start gap-4">
          <div className="shrink-0">
            {shop.shopLogo ? (
              <img
                src={shop.shopLogo}
                alt={shop.shopName}
                className="w-14 h-14 rounded-lg object-cover border border-[#c9a84c]/20"
              />
            ) : (
              <div
                className="w-14 h-14 rounded-lg flex items-center justify-center text-2xl font-black border border-[#c9a84c]/20"
                style={{
                  background: 'linear-gradient(135deg, rgba(201,168,76,0.15), rgba(201,168,76,0.05))',
                  color: '#c9a84c',
                  fontFamily: '"Playfair Display", serif',
                }}
              >
                {shop.shopName?.charAt(0) || 'G'}
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0">
            <h3
              className="text-white font-bold text-lg leading-tight mb-1 truncate"
              style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
            >
              {shop.shopName}
            </h3>
            <div className="flex items-center gap-1.5 text-[#6b6040] text-xs">
              <svg className="w-3 h-3 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <span className="truncate">{shop.city || shop.address || 'Pakistan'}</span>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1.5 shrink-0">
            <span
              className="inline-flex items-center gap-1 text-[10px] px-2 py-1 rounded-full font-medium tracking-wide"
              style={{
                background: 'rgba(201,168,76,0.1)',
                color: '#c9a84c',
                border: '1px solid rgba(201,168,76,0.2)',
              }}
            >
              ✓ Verified
            </span>
            {/* "View Details" hint */}
            <span
              className="text-[9px] font-medium opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center gap-0.5"
              style={{ color: '#4a3e20' }}
            >
              View details →
            </span>
          </div>
        </div>

        {/* ── Gold & Silver price table ── */}
        <div>
          {/* Column headers */}
          <div className="grid grid-cols-3 gap-2 mb-2 px-1">
            <div />
            <p className="text-[10px] text-center font-bold uppercase tracking-widest"
              style={{ color: 'rgba(201,168,76,0.6)' }}>
              Sell
            </p>
            <p className="text-[10px] text-center font-bold uppercase tracking-widest"
              style={{ color: 'rgba(106,171,156,0.6)' }}>
              Buy
            </p>
          </div>

          <div className="space-y-1.5">
            <PriceRow
              label="24K Gold"
              sell={`PKR ${fmt(shop.prices?.sell_24k)}`}
              buy={`PKR ${fmt(shop.prices?.buy_24k)}`}
            />
            <PriceRow
              label="23.85K Gold"
              sell={`PKR ${fmt(shop.prices?.sell_2385k)}`}
              buy={`PKR ${fmt(shop.prices?.buy_2385k)}`}
            />
            <PriceRow
              label="Silver 999"
              sell={`PKR ${fmt(shop.prices?.sell_silver)}`}
              buy={`PKR ${fmt(shop.prices?.buy_silver)}`}
            />
          </div>
        </div>

        {/* ── Currency rates ── */}
        {availableCurrencies.length > 0 && (
          <div
            className="rounded-lg p-3 space-y-2"
            style={{
              background: 'rgba(106,171,156,0.04)',
              border: '1px solid rgba(106,171,156,0.12)',
            }}
          >
            {/* Currency column headers */}
            <div className="grid grid-cols-3 gap-2 px-1 mb-1">
              <div />
              <p className="text-[10px] text-center font-bold uppercase tracking-widest"
                style={{ color: 'rgba(201,168,76,0.6)' }}>
                Sell
              </p>
              <p className="text-[10px] text-center font-bold uppercase tracking-widest"
                style={{ color: 'rgba(106,171,156,0.6)' }}>
                Buy
              </p>
            </div>

            {availableCurrencies.map((code) => {
             const info = shop.currencies[code];
              return (
                <div key={code} className="grid grid-cols-3 gap-2 items-center">
                  {/* Currency label */}
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm leading-none">{CURRENCY_FLAGS[code]}</span>
                    <span className="text-xs font-bold" style={{ color: '#8b7340' }}>{code}</span>
                  </div>
                  {/* Sell rate */}
                  <p
                    className="text-center font-mono text-xs font-semibold"
                    style={{ color: '#c9a84c' }}
                  >
                    {info?.sellRate != null ? Number(info.sellRate).toFixed(2) : '—'}
                  </p>
                  {/* Buy rate */}
                  <p
                    className="text-center font-mono text-xs font-semibold"
                    style={{ color: '#6aab9c' }}
                  >
                    {info?.buyRate != null ? Number(info.buyRate).toFixed(2) : '—'}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {/* ── Divider ── */}
        <div className="border-t border-[#c9a84c]/10" />

        {/* ── Action buttons ── */}
        <div className="flex gap-2">
          {shop.whatsappLink && (
            <a
              href={shop.whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all duration-300 hover:opacity-90 active:scale-95"
              style={{
                background: 'linear-gradient(135deg, #25d366, #128c7e)',
                color: '#fff',
              }}
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
              </svg>
              WhatsApp
            </a>
          )}

          {shop.phoneNumber && (
            <a
              href={`tel:${shop.phoneNumber}`}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all duration-300 hover:opacity-90 active:scale-95"
              style={{
                border: '1px solid rgba(201,168,76,0.3)',
                color: '#c9a84c',
                background: 'rgba(201,168,76,0.06)',
              }}
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 7V5z" />
              </svg>
              Call
            </a>
          )}

          {/* View details button */}
          <button
            onClick={() => navigate(`/shop/${shop.id}`)}
            className="flex items-center justify-center px-3 py-2.5 rounded-lg text-sm transition-all duration-300 hover:opacity-90 active:scale-95"
            style={{
              border: '1px solid rgba(201,168,76,0.15)',
              color: '#4a3e20',
              background: 'rgba(201,168,76,0.03)',
            }}
            title="View full shop details"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>

      </div>
    </div>
  );
};

const PriceRow = ({ label, sell, buy }) => (
  <div className="grid grid-cols-3 gap-2 items-center">
    <p className="text-[11px] font-medium truncate" style={{ color: '#6b6040' }}>
      {label}
    </p>
    <div
      className="rounded-md px-2 py-1.5 text-center"
      style={{
        background: 'rgba(201,168,76,0.06)',
        border: '1px solid rgba(201,168,76,0.12)',
      }}
    >
      <p className="font-mono font-bold text-xs leading-tight" style={{ color: '#c9a84c' }}>
        {sell}
      </p>
    </div>
    <div
      className="rounded-md px-2 py-1.5 text-center"
      style={{
        background: 'rgba(106,171,156,0.06)',
        border: '1px solid rgba(106,171,156,0.12)',
      }}
    >
      <p className="font-mono font-bold text-xs leading-tight" style={{ color: '#6aab9c' }}>
        {buy}
      </p>
    </div>
  </div>
);

export default ShopCard;