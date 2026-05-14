// components/HomePage/CurrencyTicker.jsx
import { useEffect, useRef } from 'react';

const CurrencyTicker = ({ currencies }) => {
  const trackRef = useRef(null);

  const currencyOrder = ['USD', 'SAR', 'AED', 'GBP', 'EUR', 'CAD', 'AUD'];

  const items = currencyOrder
    .filter((code) => currencies?.[code])
    .map((code) => ({
      code,
      rate: currencies[code].adjustedRate || currencies[code].rate,
      name: getCurrencyName(code),
    }));

  if (!items.length) return null;

  // Duplicate for seamless loop
  const doubled = [...items, ...items, ...items];

  return (
    <div className="relative bg-[#080603] border-t border-b border-[#c9a84c]/20 py-3 overflow-hidden">
      {/* Fade edges */}
      <div className="absolute left-0 top-0 bottom-0 w-16 z-10 pointer-events-none"
        style={{ background: 'linear-gradient(to right, #080603, transparent)' }} />
      <div className="absolute right-0 top-0 bottom-0 w-16 z-10 pointer-events-none"
        style={{ background: 'linear-gradient(to left, #080603, transparent)' }} />

      <div
        ref={trackRef}
        className="flex gap-0 whitespace-nowrap"
        style={{
          animation: 'ticker-scroll 30s linear infinite',
          width: 'max-content',
        }}
      >
        {doubled.map((item, idx) => (
          <span key={idx} className="inline-flex items-center gap-2 px-6">
            <span className="text-[#c9a84c]/50 text-xs font-mono tracking-widest">{item.code}</span>
            <span className="text-[#e8c96a] text-sm font-semibold font-mono">
              PKR {Number(item.rate).toFixed(2)}
            </span>
            <span className="text-[#4a3e20] text-xs">{item.name}</span>
            <span className="text-[#2a1e08] mx-2">|</span>
          </span>
        ))}
      </div>

      <style>{`
        @keyframes ticker-scroll {
          0% { transform: translateX(0); }
          100% { transform: translateX(-33.333%); }
        }
      `}</style>
    </div>
  );
};

function getCurrencyName(code) {
  const names = {
    USD: 'US Dollar', SAR: 'Saudi Riyal', AED: 'UAE Dirham',
    GBP: 'British Pound', EUR: 'Euro', CAD: 'Canadian Dollar',
    AUD: 'Australian Dollar', JPY: 'Japanese Yen', CNY: 'Chinese Yuan',
  };
  return names[code] || code;
}

export default CurrencyTicker;