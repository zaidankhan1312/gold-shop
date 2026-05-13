// frontend/src/pages/Admin_Dashboard/Prices.jsx
// Admin's dedicated page for viewing live prices and setting their own markup/difference
import { useState, useEffect, useCallback } from 'react';
import * as adminAPI from '../../services/adminApi';

// ─── Helpers ──────────────────────────────────────────────
const fmt = (n, digits = 0) =>
  n != null && !isNaN(Number(n))
    ? Number(n).toLocaleString('en-PK', { minimumFractionDigits: digits, maximumFractionDigits: digits })
    : '—';

const sanitiseDiff = (raw) => {
  let v = raw.replace(/[^0-9.\-]/g, '');
  if (v.indexOf('-') > 0) v = v.replace(/-/g, '');
  else if ((v.match(/-/g) || []).length > 1) v = '-' + v.replace(/-/g, '');
  const parts = v.split('.');
  if (parts.length > 2) v = parts[0] + '.' + parts.slice(1).join('');
  return v;
};

const CURRENCY_META = {
  USD: { name: 'US Dollar', symbol: '$', flag: '🇺🇸' },
  SAR: { name: 'Saudi Riyal', symbol: '﷼', flag: '🇸🇦' },
  AED: { name: 'UAE Dirham', symbol: 'د.إ', flag: '🇦🇪' },
  EUR: { name: 'Euro', symbol: '€', flag: '🇪🇺' },
  GBP: { name: 'British Pound', symbol: '£', flag: '🇬🇧' },
};

// ─── Icons ────────────────────────────────────────────────
const IconGold = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
    <circle cx="12" cy="12" r="9" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 7v10M9.5 9.5 12 7l2.5 2.5M9.5 14.5 12 17l2.5-2.5" />
  </svg>
);

const IconSilver = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0-8 4m8-4v10l-8 4m0-10L4 7m8 10V7" />
  </svg>
);

const IconInfo = () => (
  <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

// ─── Toast ────────────────────────────────────────────────
function Toast({ msg, type, onClose }) {
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(onClose, 4000);
    return () => clearTimeout(t);
  }, [msg, onClose]);
  if (!msg) return null;
  return (
    <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl text-sm font-semibold max-w-sm
      ${type === 'error' ? 'bg-red-600 text-white' : 'bg-emerald-600 text-white'}`}>
      <span className="flex-1">{msg}</span>
      <button onClick={onClose} className="opacity-70 hover:opacity-100 text-lg leading-none">×</button>
    </div>
  );
}

// ─── Spinner ──────────────────────────────────────────────
function Spinner() {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="relative w-12 h-12">
        <div className="absolute inset-0 rounded-full border-2 border-amber-100" />
        <div className="absolute inset-0 rounded-full border-2 border-t-amber-500 animate-spin" />
      </div>
    </div>
  );
}

// ─── Live price card ──────────────────────────────────────
function PriceCard({ label, pkrTola, usdOz, subLabel, icon, colorClass, borderClass, bgClass }) {
  return (
    <div className={`rounded-2xl border ${borderClass} ${bgClass} p-5 flex flex-col gap-3 shadow-sm hover:shadow-md transition-shadow`}>
      <div className="flex items-center justify-between">
        <p className="text-xs font-bold uppercase tracking-widest text-gray-500">{label}</p>
        <div className={`w-8 h-8 rounded-xl flex items-center justify-center bg-white/60 ${colorClass}`}>{icon}</div>
      </div>
      <div>
        <p className="text-xs text-gray-500 font-medium mb-0.5">PKR per tola</p>
        <p className="text-2xl font-bold text-gray-900 leading-tight">
          {pkrTola != null ? `PKR ${fmt(pkrTola)}` : "—"}
        </p>
        <p className="text-xs text-gray-400 mt-0.5">1 tola = 11.664 g</p>
      </div>
      <div className="border-t border-white/70 pt-3">
        <p className="text-xs text-gray-500 font-medium mb-0.5">USD per troy oz</p>
        <p className="text-lg font-bold text-gray-700">{usdOz != null ? `$${fmt(usdOz, 2)}` : "—"}</p>
        <p className="text-xs text-gray-400 mt-0.5">1 troy oz = 31.103 g</p>
      </div>
      {subLabel && (
        <span className="self-start text-xs font-semibold text-gray-500 bg-white/70 px-2.5 py-1 rounded-lg">{subLabel}</span>
      )}
    </div>
  );
}

// ─── Diff field with live preview ─────────────────────────
function DiffField({ label, value, onChange, livePrice, error }) {
  const numVal = parseFloat(value) || 0;
  const preview = livePrice != null ? livePrice + numVal : null;
  const nonZero = value !== '' && numVal !== 0;

  return (
    <div className="flex flex-col gap-2 flex-1 min-w-56 max-w-xs">
      <label className="text-xs font-bold uppercase tracking-widest text-gray-500">{label}</label>
      <div className={`relative flex items-center rounded-xl border-2 bg-white transition-colors
        ${error ? 'border-red-400' : nonZero ? 'border-amber-400' : 'border-gray-200 focus-within:border-amber-400'}`}>
        <span className="absolute left-3 text-xs font-bold text-gray-400 select-none pointer-events-none">PKR</span>
        <input
          type="text"
          inputMode="decimal"
          value={value}
          onChange={(e) => onChange(sanitiseDiff(e.target.value))}
          placeholder="0  (no markup)"
          className="w-full pl-12 pr-4 py-3 bg-transparent text-base font-bold text-gray-900 focus:outline-none rounded-xl placeholder-gray-300"
        />
        {nonZero && (
          <span className={`absolute right-3 text-xs font-bold px-2 py-0.5 rounded-full shrink-0
            ${numVal > 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-600'}`}>
            {numVal > 0 ? `+${fmt(numVal)}` : fmt(numVal)}
          </span>
        )}
      </div>
      {error && <p className="text-xs text-red-500">{error}</p>}
      <div className="bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 space-y-1.5 text-xs">
        <div className="flex justify-between text-gray-500">
          <span>Live market</span>
          <span className="font-semibold text-gray-700">{livePrice != null ? `PKR ${fmt(livePrice)}` : '—'}</span>
        </div>
        <div className="flex justify-between text-gray-500">
          <span>Your markup</span>
          <span className={`font-semibold ${numVal > 0 ? 'text-emerald-600' : numVal < 0 ? 'text-red-500' : 'text-gray-400'}`}>
            {value === '' || numVal === 0 ? 'PKR 0' : `${numVal > 0 ? '+' : ''}PKR ${fmt(numVal)}`}
          </span>
        </div>
        <div className="border-t border-gray-200 pt-1.5 flex justify-between">
          <span className="font-bold text-gray-700">Your shop price</span>
          <span className={`font-bold text-sm ${nonZero ? 'text-amber-600' : 'text-gray-800'}`}>
            {preview != null ? `PKR ${fmt(preview)}` : '—'}
          </span>
        </div>
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────
export default function AdminPrices() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pageError, setPageError] = useState('');
  const [toast, setToast] = useState({ msg: '', type: 'success' });
  const showToast = (msg, type = 'success') => setToast({ msg, type });

  // Gold form
  const [goldForm, setGoldForm] = useState({ diff_24k: '', diff_2385k: '' });
  const [goldErrors, setGoldErrors] = useState({});
  const [goldSaving, setGoldSaving] = useState(false);

  // Silver form
  const [silverInput, setSilverInput] = useState('');
  const [silverError, setSilverError] = useState('');
  const [silverSaving, setSilverSaving] = useState(false);

  // Currency form — admin can set their own currencyDiff
  const [currencyForm, setCurrencyForm] = useState({});
  const [currencyErrors, setCurrencyErrors] = useState({});
  const [currencySaving, setCurrencySaving] = useState({});

  const fetchData = useCallback(async (isRefresh = false) => {
    setPageError('');
    isRefresh ? setRefreshing(true) : setLoading(true);
    try {
      const res = await adminAPI.getDashboard();
      const d = res.data;
      setData(d);

      const gold = d.livePrices?.gold;
      const silver = d.livePrices?.silver;
      const currencies = d.livePrices?.currencies ?? {};

      setGoldForm({
        diff_24k: gold?.diff_24k != null && gold.diff_24k !== 0 ? gold.diff_24k.toString() : '',
        diff_2385k: gold?.diff_2385k != null && gold.diff_2385k !== 0 ? gold.diff_2385k.toString() : '',
      });
      setSilverInput(silver?.diff_silver != null && silver.diff_silver !== 0 ? silver.diff_silver.toString() : '');

      const initCurr = {};
      Object.keys(CURRENCY_META).forEach((code) => {
        const diff = currencies[code]?.adminDiff;
        initCurr[code] = diff != null && diff !== 0 ? diff.toString() : '';
      });
      setCurrencyForm(initCurr);
    } catch (err) {
      setPageError(err.response?.data?.message || 'Failed to load prices.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Save gold markups
  const handleGoldSave = async (e) => {
    e.preventDefault();
    const errs = {};
    if (goldForm.diff_24k !== '' && isNaN(Number(goldForm.diff_24k))) errs.diff_24k = 'Enter a valid number';
    if (goldForm.diff_2385k !== '' && isNaN(Number(goldForm.diff_2385k))) errs.diff_2385k = 'Enter a valid number';
    setGoldErrors(errs);
    if (Object.keys(errs).length) return;
    setGoldSaving(true);
    try {
      await adminAPI.updatePriceDifference({
        diff_24k: Number(goldForm.diff_24k || 0),
        diff_2385k: Number(goldForm.diff_2385k || 0),
      });
      showToast('Gold markups saved successfully');
      fetchData(true);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save gold markups', 'error');
    } finally {
      setGoldSaving(false);
    }
  };

  // Save silver markup
  const handleSilverSave = async (e) => {
    e.preventDefault();
    if (silverInput !== '' && isNaN(Number(silverInput))) {
      setSilverError('Enter a valid number');
      return;
    }
    setSilverError('');
    setSilverSaving(true);
    try {
      await adminAPI.updatePriceDifference({
        diff_silver: Number(silverInput || 0),
      });
      showToast('Silver markup saved successfully');
      fetchData(true);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save silver markup', 'error');
    } finally {
      setSilverSaving(false);
    }
  };

  // Save currency diff
  const handleCurrencySave = async (code) => {
    const raw = currencyForm[code] ?? '';
    if (raw !== '' && isNaN(Number(raw))) {
      setCurrencyErrors((e) => ({ ...e, [code]: 'Enter a valid number' }));
      return;
    }
    setCurrencyErrors((e) => ({ ...e, [code]: '' }));
    setCurrencySaving((s) => ({ ...s, [code]: true }));
    try {
      // adminDiff is saved via updatePriceDifference with currencyDiff
      await adminAPI.updatePriceDifference({
        currencyDiff: { [code]: Number(raw || 0) },
      });
      showToast(`${code} difference saved`);
      fetchData(true);
    } catch (err) {
      showToast(err.response?.data?.message || `Failed to update ${code}`, 'error');
    } finally {
      setCurrencySaving((s) => ({ ...s, [code]: false }));
    }
  };

  if (loading) return <Spinner />;

  if (pageError)
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center">
        <p className="text-xl font-bold text-gray-900">Could not load prices</p>
        <p className="text-sm text-gray-500">{pageError}</p>
        <button onClick={() => fetchData()} className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-sm font-bold rounded-xl">
          Try Again
        </button>
      </div>
    );

  const gold = data?.livePrices?.gold;
  const silver = data?.livePrices?.silver;
  const currencies = data?.livePrices?.currencies ?? {};
  const lastUpdated = data?.livePrices?.lastUpdated
    ? new Date(data.livePrices.lastUpdated).toLocaleString('en-PK', { dateStyle: 'medium', timeStyle: 'short' })
    : null;

  const goldBase24 = gold?.basePricePerTola_24k;
  const goldBase2385 = gold?.basePricePerTola_2385k;
  const silverBase = silver?.basePricePerTola;

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-gray-900">Price Management</h1>
          <p className="text-sm text-gray-500 mt-0.5">Set your markup above/below the live market rate</p>
        </div>
        <div className="flex items-center gap-3">
          {lastUpdated && (
            <p className="text-xs text-gray-400 hidden sm:block">
              Updated: <span className="font-semibold text-gray-600">{lastUpdated}</span>
            </p>
          )}
          <button
            onClick={() => fetchData(true)}
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-sm font-semibold text-gray-700 shadow-sm transition disabled:opacity-50"
          >
            <svg className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            {refreshing ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* ── 1. Live Market Prices ── */}
      <section>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-gray-400 mb-3">Live Market Prices</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
  <PriceCard
    label="Gold 24 Karat"
    pkrTola={goldBase24}
    usdOz={gold?.priceUSD}
    subLabel="Pure 24K"
    icon={<IconGold />}
    colorClass="text-yellow-600"
    borderClass="border-yellow-200"
    bgClass="bg-gradient-to-br from-yellow-50 to-amber-50"
  />
  <PriceCard
    label="Gold 23.85 Karat"
    pkrTola={goldBase2385}
    usdOz={gold?.priceUSD != null ? gold.priceUSD * (23.85/24) : null}
    subLabel="Hallmark 23.85K"
    icon={<IconGold />}
    colorClass="text-amber-600"
    borderClass="border-amber-200"
    bgClass="bg-gradient-to-br from-amber-50 to-orange-50"
  />
  <PriceCard
    label="Silver 999"
    pkrTola={silverBase}
    usdOz={silver?.priceUSD}
    subLabel="Fine Silver"
    icon={<IconSilver />}
    colorClass="text-slate-500"
    borderClass="border-slate-200"
    bgClass="bg-gradient-to-br from-slate-50 to-gray-100"
  />
</div>
      </section>

      {/* ── Gold in all currencies ── */}
     {(goldBase24 != null || silverBase != null) && (
  <section>

    {/* Gold 24K */}
    {goldBase24 != null && (
      <>
        <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">
          Gold 24K in All Currencies (per tola)
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-6">
          {Object.entries(CURRENCY_META).map(([code, meta]) => {
            const liveRate = currencies[code]?.rate;
            if (liveRate == null) return null;
            const inForeign = goldBase24 / liveRate;
            return (
              <div key={code} className="bg-white border border-yellow-100 rounded-2xl p-4 shadow-sm hover:shadow-md transition text-center">
                <p className="text-2xl mb-1 leading-none">{meta.flag}</p>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">{code}</p>
                <p className="text-lg font-bold text-gray-900 mt-1.5">{meta.symbol}{fmt(inForeign, 2)}</p>
                <p className="text-xs text-gray-400 mt-0.5">per tola</p>
              </div>
            );
          })}
        </div>
      </>
    )}

    {/* Gold 23.85K */}
    {goldBase2385 != null && (
      <>
        <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">
          Gold 23.85K in All Currencies (per tola)
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-6">
          {Object.entries(CURRENCY_META).map(([code, meta]) => {
            const liveRate = currencies[code]?.rate;
            if (liveRate == null) return null;
            const inForeign = goldBase2385 / liveRate;
            return (
              <div key={code} className="bg-white border border-amber-100 rounded-2xl p-4 shadow-sm hover:shadow-md transition text-center">
                <p className="text-2xl mb-1 leading-none">{meta.flag}</p>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">{code}</p>
                <p className="text-lg font-bold text-gray-900 mt-1.5">{meta.symbol}{fmt(inForeign, 2)}</p>
                <p className="text-xs text-gray-400 mt-0.5">per tola</p>
              </div>
            );
          })}
        </div>
      </>
    )}

    {/* Silver 999 */}
    {silverBase != null && (
      <>
        <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">
          Silver 999 in All Currencies (per tola)
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {Object.entries(CURRENCY_META).map(([code, meta]) => {
            const liveRate = currencies[code]?.rate;
            if (liveRate == null) return null;
            const inForeign = silverBase / liveRate;
            return (
              <div key={code} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm hover:shadow-md transition text-center">
                <p className="text-2xl mb-1 leading-none">{meta.flag}</p>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">{code}</p>
                <p className="text-lg font-bold text-gray-900 mt-1.5">{meta.symbol}{fmt(inForeign, 2)}</p>
                <p className="text-xs text-gray-400 mt-0.5">per tola</p>
              </div>
            );
          })}
        </div>
      </>
    )}

  </section>
)}


      {/* ── 2. Current saved shop prices ── */}
      {(gold?.myPrice_24k != null || gold?.myPrice_2385k != null || silver?.myPrice != null) && (
        <section>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-gray-400 mb-3">Your Current Shop Prices (Saved)</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { label: '24K — Your Price', price: gold?.myPrice_24k, diff: gold?.diff_24k, live: goldBase24, from: 'from-yellow-50', to: 'to-amber-100', border: 'border-yellow-200', text: 'text-yellow-700' },
              { label: '23.85K — Your Price', price: gold?.myPrice_2385k, diff: gold?.diff_2385k, live: goldBase2385, from: 'from-amber-50', to: 'to-orange-100', border: 'border-amber-200', text: 'text-amber-700' },
              { label: 'Silver 999 — Your Price', price: silver?.myPrice, diff: silver?.diff_silver, live: silverBase, from: 'from-slate-50', to: 'to-gray-100', border: 'border-slate-200', text: 'text-slate-700' },
            ].map(({ label, price, diff, live: lv, from, to, border, text }) => (
              <div key={label} className={`bg-gradient-to-br ${from} ${to} border ${border} rounded-2xl p-5`}>
                <p className={`text-xs font-bold uppercase tracking-widest ${text} mb-2`}>{label}</p>
                <p className="text-3xl font-bold text-gray-900">{price != null ? `PKR ${fmt(price)}` : '—'}</p>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  <span className="text-gray-600">Live: <span className="font-semibold">PKR {fmt(lv)}</span></span>
                  <span className={`font-semibold ${diff > 0 ? 'text-emerald-700' : diff < 0 ? 'text-red-600' : 'text-gray-500'}`}>
                    {!diff ? 'No markup' : `Markup: ${diff > 0 ? '+' : ''}PKR ${fmt(diff)}`}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── 3. Set Gold Markup ── */}
      <section className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
        <div className="flex items-start gap-3 mb-5">
          <div className="w-9 h-9 rounded-xl bg-yellow-50 border border-yellow-100 flex items-center justify-center text-yellow-600 shrink-0">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <circle cx="12" cy="12" r="9" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 7v10M9.5 9.5 12 7l2.5 2.5M9.5 14.5 12 17l2.5-2.5" />
            </svg>
          </div>
          <div>
            <h2 className="text-base font-bold text-gray-900">Set Gold Price Markup</h2>
            <p className="text-sm text-gray-500 mt-0.5">Enter your profit per tola above/below live market rate. Leave blank or enter 0 for no markup.</p>
          </div>
        </div>
         <div className="flex items-start gap-2 bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 mb-6 text-xs text-blue-700 font-medium">
          <IconInfo />
          Saving notifies all active shop admins with the new price.
        </div>
        <form onSubmit={handleGoldSave}>
          <div className="flex flex-wrap gap-6">
            <DiffField
              label="24K Difference (PKR / tola)"
              value={goldForm.diff_24k}
              onChange={(v) => setGoldForm((f) => ({ ...f, diff_24k: v }))}
              livePrice={goldBase24}
              error={goldErrors.diff_24k}
            />
            <DiffField
              label="23.85K Difference (PKR / tola)"
              value={goldForm.diff_2385k}
              onChange={(v) => setGoldForm((f) => ({ ...f, diff_2385k: v }))}
              livePrice={goldBase2385}
              error={goldErrors.diff_2385k}
            />
          </div>
          <div className="mt-6 flex items-center gap-3 flex-wrap">
            <button type="submit" disabled={goldSaving}
              className="px-7 py-3 bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white font-bold text-sm rounded-xl shadow-sm transition">
              {goldSaving ? 'Saving…' : 'Save Gold Prices'}
            </button>
            <button type="button" onClick={() => { setGoldForm({ diff_24k: '', diff_2385k: '' }); setGoldErrors({}); }}
              className="px-5 py-3 border border-gray-200 hover:bg-gray-50 text-gray-600 font-semibold text-sm rounded-xl transition">
              Reset to 0
            </button>
          </div>
        </form>
      </section>

      {/* ── 4. Set Silver Markup ── */}
      <section className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
        <div className="flex items-start gap-3 mb-5">
          <div className="w-9 h-9 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-500 shrink-0">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0-8 4m8-4v10l-8 4m0-10L4 7m8 10V7" />
            </svg>
          </div>
          <div>
            <h2 className="text-base font-bold text-gray-900">Set Silver Price Markup</h2>
            <p className="text-sm text-gray-500 mt-0.5">Your profit per tola above/below live silver rate.</p>
          </div>
        </div>
        <div className="flex items-start gap-2 bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 mb-6 text-xs text-blue-700 font-medium">
          <IconInfo />
          Saving notifies all active shop admins with the new price.
        </div>
        <form onSubmit={handleSilverSave}>
          <div className="flex flex-wrap gap-6">
            <DiffField
              label="Silver Difference (PKR / tola)"
              value={silverInput}
              onChange={(v) => { setSilverInput(v); if (silverError) setSilverError(''); }}
              livePrice={silverBase}
              error={silverError}
            />
          </div>
          <div className="mt-6 flex items-center gap-3 flex-wrap">
            <button type="submit" disabled={silverSaving}
              className="px-7 py-3 bg-slate-700 hover:bg-slate-800 disabled:opacity-60 text-white font-bold text-sm rounded-xl shadow-sm transition">
              {silverSaving ? 'Saving…' : 'Save Silver Price'}
            </button>
            <button type="button" onClick={() => { setSilverInput(''); setSilverError(''); }}
              className="px-5 py-3 border border-gray-200 hover:bg-gray-50 text-gray-600 font-semibold text-sm rounded-xl transition">
              Reset to 0
            </button>
          </div>
        </form>
      </section>

      {/* ── 5. Currency Differences ── */}
   {/* ── 5. Currency Differences ── */}
      <section className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-100">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 shrink-0">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900">Currency Exchange Rates</h2>
              <p className="text-sm text-gray-500 mt-0.5">Live interbank rates · Add your difference to set the rate shown in your shop.</p>
            </div>
          </div>
        </div>

        {/* Desktop table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                {['Currency', 'Live Rate (PKR)', 'Your Difference', 'Your Rate (PKR)', 'Gold 24K / tola', 'Action'].map((h) => (
                  <th key={h} className="text-left px-5 py-3.5 text-xs font-bold uppercase tracking-widest text-gray-400 whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {Object.entries(CURRENCY_META).map(([code, meta]) => {
                const liveRate  = currencies[code]?.rate;
                const inputVal  = currencyForm[code] ?? '';
                const numInput  = parseFloat(inputVal) || 0;
                const previewRate = liveRate != null ? liveRate + numInput : null;
                const goldInCurr  = goldBase24 != null && previewRate ? goldBase24 / previewRate : null;

                return (
                  <tr key={code} className="hover:bg-gray-50/70 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl leading-none">{meta.flag}</span>
                        <div>
                          <p className="font-bold text-gray-900">{code}</p>
                          <p className="text-xs text-gray-400">{meta.name}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-mono font-semibold text-gray-800">{liveRate != null ? `PKR ${fmt(liveRate, 2)}` : '—'}</p>
                      <p className="text-xs text-gray-400">1 {code} = PKR</p>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-col gap-1">
                        <div className={`relative flex items-center rounded-xl border-2 bg-white w-40 transition-colors
                          ${currencyErrors[code] ? 'border-red-400' : numInput !== 0 ? 'border-amber-400' : 'border-gray-200 focus-within:border-amber-400'}`}>
                          <span className="absolute left-3 text-xs text-gray-400 font-semibold select-none pointer-events-none">PKR</span>
                          <input
                            type="text"
                            inputMode="decimal"
                            placeholder="0"
                            value={inputVal}
                            onChange={(e) => {
                              const v = sanitiseDiff(e.target.value);
                              setCurrencyForm((f) => ({ ...f, [code]: v }));
                              if (currencyErrors[code]) setCurrencyErrors((er) => ({ ...er, [code]: '' }));
                            }}
                            className="w-full pl-11 pr-3 py-2.5 bg-transparent text-sm font-bold text-gray-900 focus:outline-none rounded-xl placeholder-gray-300"
                          />
                        </div>
                        {currencyErrors[code] && <p className="text-xs text-red-500">{currencyErrors[code]}</p>}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <p className={`font-mono font-bold ${numInput !== 0 ? 'text-amber-600' : 'text-gray-700'}`}>
                        {previewRate != null ? `PKR ${fmt(previewRate, 2)}` : '—'}
                      </p>
                      {numInput !== 0 && (
                        <p className={`text-xs font-semibold mt-0.5 ${numInput > 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                          {numInput > 0 ? '+' : ''}PKR {fmt(numInput, 2)}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-gray-800">{goldInCurr != null ? `${meta.symbol}${fmt(goldInCurr, 2)}` : '—'}</p>
                      <p className="text-xs text-gray-400">at your rate</p>
                    </td>
                    <td className="px-5 py-4">
                      <button
                        onClick={() => handleCurrencySave(code)}
                        disabled={currencySaving[code]}
                        className="px-5 py-2 bg-gray-900 hover:bg-gray-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition"
                      >
                        {currencySaving[code] ? 'Saving…' : 'update'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Mobile cards */}
        <div className="md:hidden divide-y divide-gray-100">
          {Object.entries(CURRENCY_META).map(([code, meta]) => {
            const currInfo = currencies[code];
            const liveRate = currInfo?.adjustedRate ?? currInfo?.rate ?? null;
            const inputVal = currencyForm[code] ?? '';
            const numInput = parseFloat(inputVal) || 0;
            const previewRate = liveRate != null ? liveRate + numInput : null;

            return (
              <div key={code} className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{meta.flag}</span>
                    <div>
                      <p className="font-bold text-gray-900">{code}</p>
                      <p className="text-xs text-gray-400">{meta.name}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-mono font-bold text-gray-800">{liveRate != null ? `PKR ${fmt(liveRate, 2)}` : '—'}</p>
                    <p className="text-xs text-gray-400">live rate</p>
                  </div>
                </div>
                <div className="flex gap-3 items-end">
                  <div className="flex-1">
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-widest block mb-1">Your Difference</label>
                    <div className={`relative flex items-center rounded-xl border-2 bg-white transition-colors
                      ${numInput !== 0 ? 'border-amber-400' : 'border-gray-200 focus-within:border-amber-400'}`}>
                      <span className="absolute left-3 text-xs text-gray-400 font-semibold select-none pointer-events-none">PKR</span>
                      <input
                        type="text"
                        inputMode="decimal"
                        placeholder="0"
                        value={inputVal}
                        onChange={(e) => setCurrencyForm((f) => ({ ...f, [code]: sanitiseDiff(e.target.value) }))}
                        className="w-full pl-11 pr-3 py-2.5 bg-transparent text-sm font-bold text-gray-900 focus:outline-none rounded-xl placeholder-gray-300"
                      />
                    </div>
                  </div>
                  <button
                    onClick={() => handleCurrencySave(code)}
                    disabled={currencySaving[code]}
                    className="px-4 py-2.5 bg-gray-900 hover:bg-gray-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition"
                  >
                    {currencySaving[code] ? '…' : 'Save'}
                  </button>
                </div>
                {previewRate != null && (
                  <p className={`text-xs font-bold ${numInput !== 0 ? 'text-amber-600' : 'text-gray-500'}`}>
                    Your rate: PKR {fmt(previewRate, 2)}{numInput !== 0 && ` (${numInput > 0 ? '+' : ''}${fmt(numInput, 2)})`}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <Toast msg={toast.msg} type={toast.type} onClose={() => setToast({ msg: '', type: 'success' })} />
    </div>
  );
}