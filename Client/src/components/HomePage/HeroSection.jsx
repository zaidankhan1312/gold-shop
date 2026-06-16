// components/HomePage/HeroSection.jsx
import { useEffect, useState } from 'react';
import { useLivePrices } from '../../hooks/useLivePrices';
import { useTheme } from '../../contexts/ThemeContext';

// ─── Helpers ────────────────────────────────────────────────────────────────
const formatPKR = (num) =>
  num ? `PKR ${Number(num).toLocaleString('en-PK', { maximumFractionDigits: 0 })}` : '—';

const formatUSD = (num) =>
  num ? `$${Number(num).toLocaleString('en-US', { maximumFractionDigits: 2 })}` : '—';

const hexToRgb = (hex) => {
  const r = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return r
    ? `${parseInt(r[1], 16)}, ${parseInt(r[2], 16)}, ${parseInt(r[3], 16)}`
    : '201, 168, 76';
};

// ─── Price Card ──────────────────────────────────────────────────────────────
const PriceCard = ({ label, value, sub, accent, isLightTheme, delay = 0 }) => {
  const [visible, setVisible] = useState(false);
  const rgb = hexToRgb(accent);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), delay);
    return () => clearTimeout(t);
  }, [delay]);

  const valueColor = isLightTheme ? '#111827' : accent;
  const labelColor = isLightTheme ? '#6b7280' : `rgba(${rgb}, 0.75)`;
  const subColor = isLightTheme ? '#9ca3af' : `rgba(${rgb}, 0.6)`;

  return (
    <div
      className={`relative rounded-2xl overflow-hidden border group
        transition-all duration-700 ease-out cursor-default select-none
        hover:-translate-y-1 hover:shadow-lg
        ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}
      style={{
        borderColor: isLightTheme ? `rgba(${rgb}, 0.3)` : `rgba(${rgb}, 0.25)`,
        background: isLightTheme
          ? `linear-gradient(145deg, rgba(${rgb},0.08) 0%, #ffffff 100%)`
          : `linear-gradient(145deg, rgba(${rgb},0.12) 0%, rgba(8,6,3,0.88) 100%)`,
        boxShadow: isLightTheme
          ? `0 2px 16px rgba(${rgb},0.10), 0 1px 4px rgba(0,0,0,0.06)`
          : `0 4px 24px rgba(0,0,0,0.4)`,
        transitionDuration: '600ms',
      }}
    >
      <div
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
        style={{ background: `radial-gradient(ellipse at 30% 20%, rgba(${rgb},0.12), transparent 65%)` }}
      />

      <div
        className="absolute top-0 left-0 right-0 h-[2px]"
        style={{ background: `linear-gradient(to right, ${accent}, rgba(${rgb},0.15))` }}
      />

      <div className="relative p-4 sm:p-5">
        <p
          className="text-[9px] sm:text-[10px] tracking-[0.18em] uppercase font-bold mb-3 truncate"
          style={{ color: labelColor }}
        >
          {label}
        </p>

        <p
          className="text-sm sm:text-lg lg:text-xl font-black font-mono leading-none tracking-tight"
          style={{ color: valueColor }}
        >
          {value}
        </p>

        <p
          className="text-[10px] sm:text-xs mt-2 font-medium"
          style={{ color: subColor }}
        >
          {sub}
        </p>
      </div>
    </div>
  );
};

// ─── Skeleton loader card ─────────────────────────────────────────────────────
const SkeletonCard = ({ theme, isLightTheme }) => (
  <div
    className="rounded-2xl border animate-pulse"
    style={{
      borderColor: `${theme.primary}20`,
      background: isLightTheme ? '#f3f4f6' : 'rgba(255,255,255,0.04)',
      height: '110px',
    }}
  />
);

// ─── Animated counter hook ────────────────────────────────────────────────────
const useFadeIn = (delay = 0) => {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), delay);
    return () => clearTimeout(t);
  }, [delay]);
  return visible;
};

// ─── Live dot ─────────────────────────────────────────────────────────────────
const LiveDot = ({ color }) => (
  <span className="relative flex h-2.5 w-2.5 shrink-0">
    <span
      className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-60"
      style={{ background: color }}
    />
    <span
      className="relative inline-flex rounded-full h-2.5 w-2.5"
      style={{ background: color }}
    />
  </span>
);

// ─── Background grid texture ─────────────────────────────────────────────────
const GridTexture = ({ primary }) => (
  <div
    className="absolute inset-0 pointer-events-none"
    style={{
      backgroundImage: `
        repeating-linear-gradient(0deg,   ${primary}08 0px, ${primary}08 1px, transparent 1px, transparent 60px),
        repeating-linear-gradient(90deg,  ${primary}08 0px, ${primary}08 1px, transparent 1px, transparent 60px)
      `,
    }}
  />
);

// ─── Hero Section ─────────────────────────────────────────────────────────────
const HeroSection = () => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const { prices, connected, lastUpdated, error } = useLivePrices('public');
  const [loading, setLoading] = useState(true);
  const { theme, isLightTheme } = useTheme();

  // Staggered fade-in triggers
  const v0 = useFadeIn(80);
  const v1 = useFadeIn(200);
  const v2 = useFadeIn(380);
  const v3 = useFadeIn(500);
  const v4 = useFadeIn(800);

  // Clock
  useEffect(() => {
    const t = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  // Set loading to false once we have prices
  useEffect(() => {
    if (prices && loading) {
      setLoading(false);
    }
  }, [prices, loading]);

  const timeStr = currentTime.toLocaleTimeString('en-PK', {
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true,
  });
  const dateStr = currentTime.toLocaleDateString('en-PK', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });

  const goldPrice = prices?.gold?.per_tola_PKR_24k;
  const gold2385Price = prices?.gold?.per_tola_PKR_2385k;
  const silverPrice = prices?.silver?.per_tola_PKR;
  const goldUSD = prices?.gold?.priceUSD;
  const silverUSD = prices?.silver?.priceUSD;
  const usdRate = prices?.currencies?.USD?.rate;

  const headingColor = isLightTheme
    ? (theme.primary === '#1a1a1a' ? '#1a1a1a' : theme.primaryDark || theme.primary)
    : theme.primary;

  const mutedColor = isLightTheme ? theme.textMuted : theme.textMuted;
  const sectionBg = theme.bg;
  const rgb = hexToRgb(theme.primary);

  if (loading) {
    return (
      <section
        className="relative min-h-screen flex flex-col justify-center overflow-hidden"
        style={{ background: sectionBg }}
      >
        <GridTexture primary={theme.primary} />
        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 pt-28 pb-20 w-full">
          <div className="flex justify-center items-center h-96">
            <div
              className="w-12 h-12 rounded-full border-2 border-t-transparent animate-spin"
              style={{ borderColor: `${theme.primary}30`, borderTopColor: theme.primary }}
            />
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      className="relative min-h-screen flex flex-col justify-center overflow-hidden"
      style={{ background: sectionBg }}
    >
      <GridTexture primary={theme.primary} />

      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full pointer-events-none"
        style={{ background: `radial-gradient(circle, rgba(${rgb},0.12) 0%, transparent 65%)` }}
      />

      <div
        className="absolute top-0 left-0 right-0 h-px"
        style={{ background: `linear-gradient(to right, transparent, ${theme.primary}, transparent)`, opacity: 0.5 }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 pt-28 sm:pt-32 pb-24 w-full">

        {/* Live clock bar */}
        <div
          className={`flex flex-wrap items-center gap-x-4 gap-y-1 mb-10 sm:mb-14
            transition-all duration-700 ease-out
            ${v0 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}
        >
          <div className="flex items-center gap-2.5">
            <LiveDot color={theme.primary} />
            <span
              className="font-mono text-xs sm:text-sm tracking-[0.15em] uppercase font-semibold"
              style={{ color: theme.primary }}
            >
              Live Market
            </span>
          </div>
          <span
            className="font-mono text-xs sm:text-sm font-semibold tabular-nums"
            style={{ color: headingColor }}
          >
            {timeStr}
          </span>
          <span
            className="hidden sm:inline text-xs sm:text-sm font-light"
            style={{ color: mutedColor }}
          >
            {dateStr}
          </span>
        </div>

        {/* Main heading */}
        <div
          className={`transition-all duration-700 ease-out mb-4
            ${v1 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}
        >
          <p
            className="text-xs sm:text-sm tracking-[0.35em] uppercase font-medium mb-4"
            style={{ color: mutedColor }}
          >
            Pakistan's Premier Exchange
          </p>

          <h1
            className="leading-none tracking-tighter font-black
              text-[clamp(3.2rem,11vw,8.5rem)]"
            style={{
              fontFamily: '"Playfair Display", Georgia, serif',
              color: headingColor,
              letterSpacing: '-0.03em',
            }}
          >
            GOLD
            <span style={{ color: theme.primary }}>KING</span>
          </h1>
        </div>

        {/* Subtitle + divider */}
        <div
          className={`transition-all duration-700 ease-out mb-12 sm:mb-16
            ${v2 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}
        >
          <div className="flex items-center gap-4 mb-5">
            <div className="h-px flex-1 max-w-[3rem]" style={{ background: theme.primary, opacity: 0.5 }} />
            <p
              className="text-sm sm:text-base tracking-[0.3em] uppercase font-light"
              style={{ color: mutedColor }}
            >
              Live Gold & Silver Exchange
            </p>
          </div>
        </div>

        {/* Price cards heading */}
        <div
          className={`flex items-center gap-3 mb-5 transition-all duration-700 ease-out
            ${v3 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}
        >
          <span
            className="text-[10px] sm:text-xs font-bold tracking-[0.2em] uppercase"
            style={{ color: mutedColor }}
          >
            Today's Rates
          </span>
          <div className="h-px flex-1" style={{ background: `${theme.primary}30` }} />
          {lastUpdated && (
            <span
              className="text-[10px] sm:text-xs font-mono"
              style={{ color: mutedColor }}
            >
              Updated {lastUpdated.toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit', hour12: true })}
            </span>
          )}
        </div>

        {/* Price cards grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <PriceCard
            label="Gold 24K / Tola"
            value={formatPKR(goldPrice)}
            sub={`${formatUSD(goldUSD)} / oz`}
            accent={theme.primary}
            isLightTheme={isLightTheme}
            delay={620}
          />
          <PriceCard
            label="Gold 23.85K / Tola"
            value={formatPKR(gold2385Price)}
            sub="23.85 Karat"
            accent={theme.primaryLight || theme.primary}
            isLightTheme={isLightTheme}
            delay={720}
          />
          <PriceCard
            label="Silver / Tola"
            value={formatPKR(silverPrice)}
            sub={`${formatUSD(silverUSD)} / oz`}
            accent="#94a3b8"
            isLightTheme={isLightTheme}
            delay={820}
          />
          <PriceCard
            label="USD Rate"
            value={usdRate ? `PKR ${Number(usdRate).toFixed(2)}` : '—'}
            sub="Per Dollar"
            accent="#22d3ee"
            isLightTheme={isLightTheme}
            delay={920}
          />
        </div>

        {/* Error banner */}
        {error && (
          <div className="mt-4 flex items-center gap-2 px-4 py-2.5 rounded-xl border border-amber-500/20 bg-amber-500/05">
            <span className="text-amber-400 text-xs">⚠</span>
            <p className="text-amber-400/80 text-xs">{error}</p>
          </div>
        )}

        {/* Live connection indicator */}
        {connected && !error && (
          <div className="mt-2 flex items-center justify-end gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="text-xs text-emerald-600 font-medium">Live updates</span>
          </div>
        )}

        {/* Policy note */}
        <div
          className={`mt-8 rounded-2xl px-5 py-4 max-w-2xl transition-all duration-700 ease-out
            ${v4 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}
          style={{
            background: `rgba(${rgb}, 0.06)`,
            border: `1px solid rgba(${rgb}, 0.2)`,
          }}
        >
          <div className="flex items-start gap-3">
            <div
              className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5"
              style={{ background: `rgba(${rgb}, 0.2)` }}
            >
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                <circle cx="5" cy="5" r="4" stroke={theme.primary} strokeWidth="1.5" />
                <path d="M5 4v3M5 3v.5" stroke={theme.primary} strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </div>
            <p className="text-xs sm:text-sm leading-relaxed" style={{ color: mutedColor }}>
              <span className="font-bold" style={{ color: headingColor }}>Policy: </span>
              Price is locked at time of payment. If payment is not received promptly, the current market
              price applies at time of visit.
            </p>
          </div>
        </div>

      </div>

      {/* Bottom gradient fade */}
      <div
        className="absolute bottom-0 left-0 right-0 h-40 pointer-events-none"
        style={{ background: `linear-gradient(to top, ${theme.bg}, transparent)` }}
      />

      {/* Scroll indicator */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2">
        <span
          className="text-[10px] tracking-[0.25em] uppercase font-medium"
          style={{ color: mutedColor }}
        >
          Explore
        </span>
        <div
          className="w-5 h-8 rounded-full border flex items-start justify-center pt-1.5"
          style={{ borderColor: `${theme.primary}50` }}
        >
          <div
            className="w-1 h-2 rounded-full animate-bounce"
            style={{ background: theme.primary }}
          />
        </div>
      </div>
    </section>
  );
};

export default HeroSection;