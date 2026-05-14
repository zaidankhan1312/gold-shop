// components/HomePage/HeroSection.jsx
import { useEffect, useState } from 'react';

const HeroSection = ({ marketPrices, lastUpdated }) => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    const showTimer = setTimeout(() => setVisible(true), 100);
    return () => { clearInterval(timer); clearTimeout(showTimer); };
  }, []);

  const formatPKR = (num) =>
    num ? `PKR ${Number(num).toLocaleString('en-PK', { maximumFractionDigits: 0 })}` : '—';

  const formatUSD = (num) =>
    num ? `$${Number(num).toLocaleString('en-US', { maximumFractionDigits: 2 })}` : '—';

  const timeStr = currentTime.toLocaleTimeString('en-PK', {
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true,
  });

  const dateStr = currentTime.toLocaleDateString('en-PK', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });

  return (
    <section className="relative min-h-screen flex flex-col justify-center overflow-hidden bg-[#0a0804]">
      {/* Background texture */}
      <div
        className="absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage: `repeating-linear-gradient(
            45deg,
            #c9a84c 0px,
            #c9a84c 1px,
            transparent 1px,
            transparent 60px
          ), repeating-linear-gradient(
            -45deg,
            #c9a84c 0px,
            #c9a84c 1px,
            transparent 1px,
            transparent 60px
          )`,
        }}
      />

      {/* Radial glow center */}
      <div className="absolute inset-0 pointer-events-none">
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-200 h-200 rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(201,168,76,0.08) 0%, transparent 70%)',
          }}
        />
      </div>

      {/* Top accent line */}
      <div className="absolute top-0 left-0 right-0 h-px bg-linear-to-r from-transparent via-[#c9a84c] to-transparent opacity-60" />

      <div className="relative z-10 max-w-7xl mx-auto px-6 pt-32 pb-20 w-full">
        {/* Live clock */}
        <div
          className={`flex items-center gap-3 mb-12 transition-all duration-700 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}
          style={{ transitionDelay: '0ms' }}
        >
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#c9a84c] opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#c9a84c]" />
          </span>
          <span className="font-mono text-[#c9a84c] text-sm tracking-widest uppercase">
            Live Market — {timeStr}
          </span>
          <span className="text-[#6b5a2e] text-sm font-light hidden sm:inline">
            {dateStr}
          </span>
        </div>

        {/* Main heading */}
        <div
          className={`transition-all duration-700 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}
          style={{ transitionDelay: '100ms' }}
        >
          <h1
            className="text-[clamp(3rem,10vw,8rem)] font-black leading-none tracking-tighter mb-2"
            style={{
              fontFamily: '"Playfair Display", Georgia, serif',
              background: 'linear-gradient(135deg, #f0d080 0%, #c9a84c 40%, #8b6914 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            GOLDCHAIN
          </h1>
          <p className="text-[#8b7340] text-lg sm:text-xl tracking-[0.4em] uppercase font-light mb-8">
            Pakistan's Live Gold Exchange
          </p>
        </div>

        {/* Live price cards */}
        <div
          className={`grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mt-12 transition-all duration-700 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'}`}
          style={{ transitionDelay: '200ms' }}
        >
          <PriceCard
            label="Gold 24K / Tola"
            value={formatPKR(marketPrices?.gold?.per_tola_PKR_24k)}
            sub={formatUSD(marketPrices?.gold?.per_oz_USD) + ' / oz'}
            accent="#c9a84c"
          />
          <PriceCard
            label="Gold 23.85K / Tola"
            value={formatPKR(marketPrices?.gold?.per_tola_PKR_2385k)}
            sub="23.85 Karat"
            accent="#b8964a"
          />
          <PriceCard
            label="Silver / Tola"
            value={formatPKR(marketPrices?.silver?.per_tola_PKR)}
            sub={formatUSD(marketPrices?.silver?.per_oz_USD) + ' / oz'}
            accent="#a8a8b0"
          />
          <PriceCard
            label="USD Rate"
            value={marketPrices?.currencies?.USD?.adjustedRate
              ? `PKR ${Number(marketPrices.currencies.USD.adjustedRate).toFixed(2)}`
              : '—'}
            sub="Per Dollar"
            accent="#6aab9c"
          />
        </div>

        {/* Policy note */}
        <div
          className={`mt-8 border border-[#c9a84c]/20 rounded px-4 py-3 max-w-2xl transition-all duration-700 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}
          style={{ transitionDelay: '350ms', background: 'rgba(201,168,76,0.04)' }}
        >
          <p className="text-[#8b7340] text-xs sm:text-sm leading-relaxed">
            <span className="text-[#c9a84c] font-semibold">Policy: </span>
            Price is locked at time of payment. If payment is not received promptly, the current market price applies at time of visit.
          </p>
        </div>

        {/* Last updated */}
        {lastUpdated && (
          <p className="text-[#4a3e20] text-xs mt-4 font-mono">
            Prices updated: {new Date(lastUpdated).toLocaleTimeString('en-PK')}
          </p>
        )}
      </div>

      {/* Bottom fade */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-linear-to-t from-[#0a0804] to-transparent" />

      {/* Scroll indicator */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 animate-bounce">
        <span className="text-[#4a3e20] text-xs tracking-widest uppercase">Explore Shops</span>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path d="M8 3L8 13M8 13L3 8M8 13L13 8" stroke="#c9a84c" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </section>
  );
};

const PriceCard = ({ label, value, sub, accent }) => (
  <div
    className="relative rounded-lg p-4 sm:p-5 border overflow-hidden group hover:scale-[1.02] transition-transform duration-300"
    style={{
      borderColor: `${accent}30`,
      background: `linear-gradient(135deg, rgba(${hexToRgb(accent)},0.06) 0%, rgba(10,8,4,0.8) 100%)`,
    }}
  >
    <div
      className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
      style={{ background: `radial-gradient(circle at top left, rgba(${hexToRgb(accent)},0.08), transparent 70%)` }}
    />
    <p className="text-[10px] sm:text-xs tracking-widest uppercase mb-2 font-medium" style={{ color: `${accent}99` }}>
      {label}
    </p>
    <p className="text-base sm:text-xl font-bold font-mono leading-tight" style={{ color: accent }}>
      {value}
    </p>
    <p className="text-[10px] sm:text-xs mt-1" style={{ color: `${accent}60` }}>
      {sub}
    </p>
  </div>
);

function hexToRgb(hex) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}`
    : '201, 168, 76';
}

export default HeroSection;