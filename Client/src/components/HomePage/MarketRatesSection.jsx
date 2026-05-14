// components/HomePage/MarketRatesSection.jsx

const MarketRatesSection = ({ marketPrices }) => {
  const formatPKR = (n) =>
    n != null ? `PKR ${Number(n).toLocaleString('en-PK', { maximumFractionDigits: 0 })}` : '—';
  const formatUSD = (n) =>
    n != null ? `$${Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 })}` : '—';

  const currencyOrder = ['USD', 'SAR', 'AED', 'GBP', 'EUR', 'CAD', 'AUD'];
  const currencies = currencyOrder
    .filter((c) => marketPrices?.currencies?.[c])
    .map((code) => ({
      code,
      rate: marketPrices.currencies[code].adjustedRate ?? marketPrices.currencies[code].rate,
      name: getCurrencyName(code),
      flag: getFlag(code),
    }));

  return (
    <section className="bg-[#080603] py-20 px-6">
      <div className="max-w-7xl mx-auto">
        {/* Section header */}
        <div className="flex items-center gap-4 mb-12">
          <div className="flex-1 h-px bg-linear-to-r from-transparent to-[#c9a84c]/30" />
          <div className="text-center">
            <p className="text-[#c9a84c] text-xs tracking-[0.4em] uppercase font-medium mb-1">Today's Rates</p>
            <h2
              className="text-3xl sm:text-4xl font-black tracking-tight text-white"
              style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
            >
              Market Overview
            </h2>
          </div>
          <div className="flex-1 h-px bg-linear-to-l from-transparent to-[#c9a84c]/30" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Gold panel */}
          <div className="lg:col-span-1 rounded-xl border border-[#c9a84c]/20 p-6 relative overflow-hidden"
            style={{ background: 'linear-gradient(145deg, rgba(201,168,76,0.07) 0%, rgba(8,6,3,1) 60%)' }}>
            <div className="absolute top-0 right-0 w-48 h-48 opacity-5"
              style={{
                background: 'radial-gradient(circle, #c9a84c 0%, transparent 70%)',
                transform: 'translate(30%, -30%)',
              }} />
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-full flex items-center justify-center text-xl"
                style={{ background: 'rgba(201,168,76,0.15)' }}>
                ⚜
              </div>
              <div>
                <p className="text-[#c9a84c] text-xs tracking-widest uppercase">Precious Metal</p>
                <h3 className="text-white font-bold text-lg">Gold</h3>
              </div>
            </div>
            <div className="space-y-4">
              <RateRow label="24K / Tola" value={formatPKR(marketPrices?.gold?.per_tola_PKR_24k)} accent="#c9a84c" />
              <RateRow label="23.85K / Tola" value={formatPKR(marketPrices?.gold?.per_tola_PKR_2385k)} accent="#b8964a" />
              <RateRow label="International" value={formatUSD(marketPrices?.gold?.per_oz_USD) + ' / oz'} accent="#8b7340" />
            </div>
          </div>

          {/* Silver panel */}
          <div className="rounded-xl border border-[#a8a8b0]/20 p-6 relative overflow-hidden"
            style={{ background: 'linear-gradient(145deg, rgba(168,168,176,0.07) 0%, rgba(8,6,3,1) 60%)' }}>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-full flex items-center justify-center text-xl"
                style={{ background: 'rgba(168,168,176,0.15)' }}>
                ◈
              </div>
              <div>
                <p className="text-[#a8a8b0] text-xs tracking-widest uppercase">Precious Metal</p>
                <h3 className="text-white font-bold text-lg">Silver</h3>
              </div>
            </div>
            <div className="space-y-4">
              <RateRow label="Per Tola" value={formatPKR(marketPrices?.silver?.per_tola_PKR)} accent="#a8a8b0" />
              <RateRow label="International" value={formatUSD(marketPrices?.silver?.per_oz_USD) + ' / oz'} accent="#888890" />
            </div>
          </div>

          {/* Currency rates */}
          <div className="rounded-xl border border-[#1e4a3e]/40 p-6 relative overflow-hidden"
            style={{ background: 'linear-gradient(145deg, rgba(106,171,156,0.07) 0%, rgba(8,6,3,1) 60%)' }}>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-full flex items-center justify-center text-xl"
                style={{ background: 'rgba(106,171,156,0.15)' }}>
                ₿
              </div>
              <div>
                <p className="text-[#6aab9c] text-xs tracking-widest uppercase">Foreign Exchange</p>
                <h3 className="text-white font-bold text-lg">Currencies</h3>
              </div>
            </div>
            <div className="space-y-3">
              {currencies.map(({ code, rate, name, flag }) => (
                <div key={code} className="flex items-center justify-between py-1 border-b border-white/5">
                  <div className="flex items-center gap-2">
                    <span className="text-base">{flag}</span>
                    <div>
                      <p className="text-white text-sm font-semibold leading-none">{code}</p>
                      <p className="text-[#4a4a4a] text-[10px]">{name}</p>
                    </div>
                  </div>
                  <p className="text-[#6aab9c] font-mono font-bold text-sm">
                    PKR {Number(rate).toFixed(2)}
                  </p>
                </div>
              ))}
              {currencies.length === 0 && (
                <p className="text-[#4a3e20] text-sm">Loading rates...</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

const RateRow = ({ label, value, accent }) => (
  <div className="flex items-center justify-between py-3 border-b border-white/5">
    <p className="text-[#6b6040] text-sm">{label}</p>
    <p className="font-mono font-bold text-base" style={{ color: accent }}>{value}</p>
  </div>
);

function getCurrencyName(code) {
  const names = {
    USD: 'US Dollar', SAR: 'Saudi Riyal', AED: 'UAE Dirham',
    GBP: 'British Pound', EUR: 'Euro', CAD: 'Canadian Dollar',
    AUD: 'Australian Dollar', JPY: 'Japanese Yen',
  };
  return names[code] || code;
}

function getFlag(code) {
  const flags = {
    USD: '🇺🇸', SAR: '🇸🇦', AED: '🇦🇪', GBP: '🇬🇧',
    EUR: '🇪🇺', CAD: '🇨🇦', AUD: '🇦🇺', JPY: '🇯🇵',
  };
  return flags[code] || '💱';
}

export default MarketRatesSection;