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
const IconRefresh = ({ spin }) => (
  <svg className={`w-4 h-4 ${spin ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
  </svg>
);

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

const IconCurrency = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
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
function PageSpinner() {
  return (
    <div className="flex items-center justify-center min-h-96 gap-4">
      <div className="relative w-10 h-10">
        <div className="absolute inset-0 rounded-full border-2 border-amber-100" />
        <div className="absolute inset-0 rounded-full border-2 border-t-amber-500 animate-spin" />
      </div>
      <span className="text-gray-500 text-sm font-medium">Loading live prices…</span>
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

// ─── Diff input with live preview ─────────────────────────
function DiffField({ label, value, onChange, livePrice, error, accentColor = "amber" }) {
  const numVal = parseFloat(value) || 0;
  const preview = livePrice != null ? livePrice + numVal : null;
  const isNonZero = value !== "" && numVal !== 0;

  const borderActive = accentColor === "blue"
    ? "border-blue-400"
    : "border-amber-400";
  const focusBorder = accentColor === "blue"
    ? "focus-within:border-blue-400"
    : "focus-within:border-amber-400";
  const previewTextColor = accentColor === "blue"
    ? "text-blue-600"
    : "text-amber-600";

  return (
    <div className="flex flex-col gap-2 flex-1 min-w-60 max-w-xs">
      <label className="text-xs font-bold uppercase tracking-widest text-gray-500">{label}</label>
      <div className={`relative flex items-center rounded-xl border-2 bg-white transition-colors
        ${error ? "border-red-400" : isNonZero ? borderActive : `border-gray-200 ${focusBorder}`}`}>
        <span className="absolute left-3 text-xs font-bold text-gray-400 select-none pointer-events-none">PKR</span>
        <input
          type="text"
          inputMode="decimal"
          value={value}
          onChange={(e) => onChange(sanitiseDiff(e.target.value))}
          placeholder="0  (no difference)"
          className="w-full pl-12 pr-4 py-3 bg-transparent text-base font-bold text-gray-900 focus:outline-none rounded-xl placeholder-gray-300"
        />
        {isNonZero && (
          <span className={`absolute right-3 text-xs font-bold px-2 py-0.5 rounded-full shrink-0
            ${numVal > 0 ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-600"}`}>
            {numVal > 0 ? `+${fmt(numVal)}` : fmt(numVal)}
          </span>
        )}
      </div>
      {error && <p className="text-xs text-red-500 flex items-center gap-1"><IconInfo />{error}</p>}
      <div className="bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 space-y-1.5 text-xs">
        <div className="flex justify-between text-gray-500">
          <span>Live market</span>
          <span className="font-semibold text-gray-700">{livePrice != null ? `PKR ${fmt(livePrice)}` : "—"}</span>
        </div>
        <div className="flex justify-between text-gray-500">
          <span>Difference</span>
          <span className={`font-semibold ${numVal > 0 ? "text-emerald-600" : numVal < 0 ? "text-red-500" : "text-gray-400"}`}>
            {value === "" || numVal === 0 ? "PKR 0" : `${numVal > 0 ? "+" : ""}PKR ${fmt(numVal)}`}
          </span>
        </div>
        <div className="border-t border-gray-200 pt-1.5 flex justify-between">
          <span className="font-bold text-gray-700">Final price</span>
          <span className={`font-bold text-sm ${isNonZero ? previewTextColor : "text-gray-800"}`}>
            {preview != null ? `PKR ${fmt(preview)}` : "—"}
          </span>
        </div>
      </div>
    </div>
  );
}

// ─── Section wrapper ──────────────────────────────────────
function SectionCard({ icon, iconBg, title, description, children }) {
  return (
    <section className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
      <div className="flex items-start gap-3 mb-5">
        <div className={`w-9 h-9 rounded-xl ${iconBg} flex items-center justify-center shrink-0`}>{icon}</div>
        <div>
          <h2 className="text-base font-bold text-gray-900">{title}</h2>
          <p className="text-sm text-gray-500 mt-0.5">{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

// ─── Buy / Sell Tab Toggle ────────────────────────────────
function PriceTypeTabs({ active, onChange }) {
  return (
    <div className="inline-flex rounded-xl border border-gray-200 bg-gray-50 p-1 gap-1">
      <button
        type="button"
        onClick={() => onChange("sell")}
        className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-widest transition-all ${
          active === "sell"
            ? "bg-amber-500 text-white shadow-sm"
            : "text-gray-500 hover:text-gray-700"
        }`}
      >
        Sell Price
        <span className="ml-1.5 font-normal normal-case tracking-normal text-[10px] opacity-70">(customer buys)</span>
      </button>
      <button
        type="button"
        onClick={() => onChange("buy")}
        className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-widest transition-all ${
          active === "buy"
            ? "bg-blue-500 text-white shadow-sm"
            : "text-gray-500 hover:text-gray-700"
        }`}
      >
        Buy Price
        <span className="ml-1.5 font-normal normal-case tracking-normal text-[10px] opacity-70">(customer sells)</span>
      </button>
    </div>
  );
}

// ─── Currency Table Row Component ─────────────────────────
function CurrencyTableRow({ code, meta, liveRate, goldPKR_24k, inputVal, accentColor, error, saving, onInputChange, onSave, rateLabel }) {
  const numInput = parseFloat(inputVal) || 0;
  const previewRate = liveRate != null ? liveRate + numInput : null;
  const goldInCurr = goldPKR_24k != null && previewRate ? goldPKR_24k / previewRate : null;

  const isNonZero = numInput !== 0;
  const borderActive = accentColor === "blue" ? "border-blue-400" : "border-amber-400";
  const focusBorder = accentColor === "blue" ? "focus-within:border-blue-400" : "focus-within:border-amber-400";
  const rateTextColor = accentColor === "blue" ? "text-blue-600" : "text-amber-600";
  const btnClass = accentColor === "blue"
    ? "bg-blue-600 hover:bg-blue-700"
    : "bg-gray-900 hover:bg-gray-700";

  return (
    <tr className="hover:bg-gray-50/70 transition-colors">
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
        <p className="font-mono font-semibold text-gray-800">{liveRate != null ? `PKR ${fmt(liveRate, 2)}` : "—"}</p>
        <p className="text-xs text-gray-400">1 {code} = PKR</p>
      </td>
      <td className="px-5 py-4">
        <div className="flex flex-col gap-1">
          <div className={`relative flex items-center rounded-xl border-2 bg-white transition-colors w-40
            ${error ? "border-red-400" : isNonZero ? borderActive : `border-gray-200 ${focusBorder}`}`}>
            <span className="absolute left-3 text-xs text-gray-400 font-semibold select-none pointer-events-none">PKR</span>
            <input
              type="text"
              inputMode="decimal"
              placeholder="0"
              value={inputVal}
              onChange={(e) => onInputChange(sanitiseDiff(e.target.value))}
              className="w-full pl-11 pr-3 py-2.5 bg-transparent text-sm font-bold text-gray-900 focus:outline-none rounded-xl placeholder-gray-300"
            />
          </div>
          {error && <p className="text-xs text-red-500 flex items-center gap-1"><IconInfo />{error}</p>}
        </div>
      </td>
      <td className="px-5 py-4">
        <p className={`font-mono font-bold ${isNonZero ? rateTextColor : "text-gray-700"}`}>
          {previewRate != null ? `PKR ${fmt(previewRate, 2)}` : "—"}
        </p>
        {isNonZero && (
          <p className={`text-xs font-semibold mt-0.5 ${numInput > 0 ? "text-emerald-600" : "text-red-500"}`}>
            {numInput > 0 ? "+" : ""}PKR {fmt(numInput, 2)}
          </p>
        )}
      </td>
      <td className="px-5 py-4">
        <p className="font-semibold text-gray-800">{goldInCurr != null ? `${meta.symbol}${fmt(goldInCurr, 2)}` : "—"}</p>
        <p className="text-xs text-gray-400">at {rateLabel} rate</p>
      </td>
      <td className="px-5 py-4">
        <button
          onClick={onSave}
          disabled={saving}
          className={`px-5 py-2 ${btnClass} disabled:opacity-50 text-white text-xs font-bold rounded-xl transition`}
        >
          {saving ? "Saving…" : "Update"}
        </button>
      </td>
    </tr>
  );
}

// Mobile currency row
function CurrencyMobileRow({ code, meta, liveRate, goldPKR_24k, inputVal, accentColor, saving, onInputChange, onSave, rateLabel }) {
  const numInput = parseFloat(inputVal) || 0;
  const previewRate = liveRate != null ? liveRate + numInput : null;
  const goldInCurr = goldPKR_24k != null && previewRate ? goldPKR_24k / previewRate : null;

  const isNonZero = numInput !== 0;
  const borderActive = accentColor === "blue" ? "border-blue-400" : "border-amber-400";
  const focusBorder = accentColor === "blue" ? "focus-within:border-blue-400" : "focus-within:border-amber-400";
  const rateColor = accentColor === "blue" ? "text-blue-600" : "text-amber-600";
  const btnClass = accentColor === "blue"
    ? "bg-blue-600 hover:bg-blue-700"
    : "bg-gray-900 hover:bg-gray-700";

  return (
    <div className="p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xl">{meta.flag}</span>
          <div>
            <p className="font-bold text-gray-900">{code}</p>
            <p className="text-xs text-gray-400">{meta.name}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="font-mono font-bold text-gray-800">{liveRate != null ? `PKR ${fmt(liveRate, 2)}` : "—"}</p>
          <p className="text-xs text-gray-400">live rate</p>
        </div>
      </div>
      <div className="flex gap-3 items-end">
        <div className="flex-1">
          <label className="text-xs font-bold text-gray-400 uppercase tracking-widest block mb-1">
            {rateLabel === "sell" ? "Sell" : "Buy"} Difference
          </label>
          <div className={`relative flex items-center rounded-xl border-2 bg-white transition-colors
            ${isNonZero ? borderActive : `border-gray-200 ${focusBorder}`}`}>
            <span className="absolute left-3 text-xs text-gray-400 font-semibold select-none pointer-events-none">PKR</span>
            <input
              type="text"
              inputMode="decimal"
              placeholder="0"
              value={inputVal}
              onChange={(e) => onInputChange(sanitiseDiff(e.target.value))}
              className="w-full pl-11 pr-3 py-2.5 bg-transparent text-sm font-bold text-gray-900 focus:outline-none rounded-xl placeholder-gray-300"
            />
          </div>
        </div>
        <button
          onClick={onSave}
          disabled={saving}
          className={`px-4 py-2.5 ${btnClass} disabled:opacity-50 text-white text-xs font-bold rounded-xl transition`}
        >
          {saving ? "…" : "Save"}
        </button>
      </div>
      {previewRate != null && (
        <div className="flex justify-between text-xs">
          <span className={`font-bold ${isNonZero ? rateColor : "text-gray-500"}`}>
            {rateLabel === "sell" ? "Sell" : "Buy"} rate: PKR {fmt(previewRate, 2)}
            {isNonZero && ` (${numInput > 0 ? "+" : ""}${fmt(numInput, 2)})`}
          </span>
          {goldInCurr != null && (
            <span className="text-gray-500">Gold: {meta.symbol}{fmt(goldInCurr, 2)}/tola</span>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────
export default function AdminPrices() {
  const [prices, setPrices] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pageError, setPageError] = useState('');
  const [toast, setToast] = useState({ msg: '', type: 'success' });
  const showToast = (msg, type = 'success') => setToast({ msg, type });

  // Gold forms
  const [goldSellForm, setGoldSellForm] = useState({ diff_24k: '', diff_2385k: '' });
  const [goldSellErrors, setGoldSellErrors] = useState({});
  const [goldSellSaving, setGoldSellSaving] = useState(false);

  const [goldBuyForm, setGoldBuyForm] = useState({ buy_diff_24k: '', buy_diff_2385k: '' });
  const [goldBuyErrors, setGoldBuyErrors] = useState({});
  const [goldBuySaving, setGoldBuySaving] = useState(false);

  const [goldTab, setGoldTab] = useState('sell');

  // Silver forms
  const [silverSellInput, setSilverSellInput] = useState('');
  const [silverSellError, setSilverSellError] = useState('');
  const [silverSellSaving, setSilverSellSaving] = useState(false);

  const [silverBuyInput, setSilverBuyInput] = useState('');
  const [silverBuyError, setSilverBuyError] = useState('');
  const [silverBuySaving, setSilverBuySaving] = useState(false);

  const [silverTab, setSilverTab] = useState('sell');

  // Currency forms
  const [currencySellForm, setCurrencySellForm] = useState({});
  const [currencySellErrors, setCurrencySellErrors] = useState({});
  const [currencySellSaving, setCurrencySellSaving] = useState({});

  const [currencyBuyForm, setCurrencyBuyForm] = useState({});
  const [currencyBuyErrors, setCurrencyBuyErrors] = useState({});
  const [currencyBuySaving, setCurrencyBuySaving] = useState({});

  const [currencyTab, setCurrencyTab] = useState('sell');

  const fetchData = useCallback(async (isRefresh = false) => {
    setPageError('');
    isRefresh ? setRefreshing(true) : setLoading(true);
    try {
      const res = await adminAPI.getDashboard();
      const d = res.data;
      setPrices(d);

      const gold = d.livePrices?.gold;
      const silver = d.livePrices?.silver;
      const currencies = d.livePrices?.currencies ?? {};

      // Gold sell form
      setGoldSellForm({
        diff_24k: gold?.diff_24k != null && gold.diff_24k !== 0 ? gold.diff_24k.toString() : '',
        diff_2385k: gold?.diff_2385k != null && gold.diff_2385k !== 0 ? gold.diff_2385k.toString() : '',
      });

      // Gold buy form
      setGoldBuyForm({
        buy_diff_24k: gold?.buy_diff_24k != null && gold.buy_diff_24k !== 0 ? gold.buy_diff_24k.toString() : '',
        buy_diff_2385k: gold?.buy_diff_2385k != null && gold.buy_diff_2385k !== 0 ? gold.buy_diff_2385k.toString() : '',
      });

      // Silver forms
      setSilverSellInput(silver?.diff_silver != null && silver.diff_silver !== 0 ? silver.diff_silver.toString() : '');
      setSilverBuyInput(silver?.buy_diff_silver != null && silver.buy_diff_silver !== 0 ? silver.buy_diff_silver.toString() : '');

      // Currency forms
      const initSell = {};
      const initBuy = {};
      Object.keys(CURRENCY_META).forEach((code) => {
        const sellDiff = currencies[code]?.adminDiff;
        const buyDiff = currencies[code]?.adminBuyDiff;
        initSell[code] = sellDiff != null && sellDiff !== 0 ? sellDiff.toString() : '';
        initBuy[code] = buyDiff != null && buyDiff !== 0 ? buyDiff.toString() : '';
      });
      setCurrencySellForm(initSell);
      setCurrencyBuyForm(initBuy);
    } catch (err) {
      setPageError(err.response?.data?.message || 'Failed to load prices.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Save handlers
  const handleGoldSellSave = async (e) => {
    e.preventDefault();
    const errs = {};
    if (goldSellForm.diff_24k !== '' && isNaN(Number(goldSellForm.diff_24k))) errs.diff_24k = 'Enter a valid number';
    if (goldSellForm.diff_2385k !== '' && isNaN(Number(goldSellForm.diff_2385k))) errs.diff_2385k = 'Enter a valid number';
    setGoldSellErrors(errs);
    if (Object.keys(errs).length) return;
    setGoldSellSaving(true);
    try {
      await adminAPI.updatePriceDifference({
        diff_24k: Number(goldSellForm.diff_24k || 0),
        diff_2385k: Number(goldSellForm.diff_2385k || 0),
      });
      showToast('Gold sell prices saved successfully');
      fetchData(true);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save gold sell prices', 'error');
    } finally {
      setGoldSellSaving(false);
    }
  };

  const handleGoldBuySave = async (e) => {
    e.preventDefault();
    const errs = {};
    if (goldBuyForm.buy_diff_24k !== '' && isNaN(Number(goldBuyForm.buy_diff_24k))) errs.buy_diff_24k = 'Enter a valid number';
    if (goldBuyForm.buy_diff_2385k !== '' && isNaN(Number(goldBuyForm.buy_diff_2385k))) errs.buy_diff_2385k = 'Enter a valid number';
    setGoldBuyErrors(errs);
    if (Object.keys(errs).length) return;
    setGoldBuySaving(true);
    try {
      await adminAPI.updatePriceDifference({
        buy_diff_24k: Number(goldBuyForm.buy_diff_24k || 0),
        buy_diff_2385k: Number(goldBuyForm.buy_diff_2385k || 0),
      });
      showToast('Gold buy prices saved successfully');
      fetchData(true);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save gold buy prices', 'error');
    } finally {
      setGoldBuySaving(false);
    }
  };

  const handleSilverSellSave = async (e) => {
    e.preventDefault();
    if (silverSellInput !== '' && isNaN(Number(silverSellInput))) {
      setSilverSellError('Enter a valid number');
      return;
    }
    setSilverSellError('');
    setSilverSellSaving(true);
    try {
      await adminAPI.updatePriceDifference({ diff_silver: Number(silverSellInput || 0) });
      showToast('Silver sell price saved successfully');
      fetchData(true);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save silver sell price', 'error');
    } finally {
      setSilverSellSaving(false);
    }
  };

  const handleSilverBuySave = async (e) => {
    e.preventDefault();
    if (silverBuyInput !== '' && isNaN(Number(silverBuyInput))) {
      setSilverBuyError('Enter a valid number');
      return;
    }
    setSilverBuyError('');
    setSilverBuySaving(true);
    try {
      await adminAPI.updatePriceDifference({ buy_diff_silver: Number(silverBuyInput || 0) });
      showToast('Silver buy price saved successfully');
      fetchData(true);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save silver buy price', 'error');
    } finally {
      setSilverBuySaving(false);
    }
  };

  const handleCurrencySellSave = async (code) => {
    const raw = currencySellForm[code] ?? '';
    if (raw !== '' && isNaN(Number(raw))) {
      setCurrencySellErrors((e) => ({ ...e, [code]: 'Enter a valid number' }));
      return;
    }
    setCurrencySellErrors((e) => ({ ...e, [code]: '' }));
    setCurrencySellSaving((s) => ({ ...s, [code]: true }));
    try {
      await adminAPI.updatePriceDifference({ currencyDiff: { [code]: Number(raw || 0) } });
      showToast(`${code} sell difference saved`);
      fetchData(true);
    } catch (err) {
      showToast(err.response?.data?.message || `Failed to update ${code} sell difference`, 'error');
    } finally {
      setCurrencySellSaving((s) => ({ ...s, [code]: false }));
    }
  };

  const handleCurrencyBuySave = async (code) => {
    const raw = currencyBuyForm[code] ?? '';
    if (raw !== '' && isNaN(Number(raw))) {
      setCurrencyBuyErrors((e) => ({ ...e, [code]: 'Enter a valid number' }));
      return;
    }
    setCurrencyBuyErrors((e) => ({ ...e, [code]: '' }));
    setCurrencyBuySaving((s) => ({ ...s, [code]: true }));
    try {
      await adminAPI.updatePriceDifference({ currencyBuyDiff: { [code]: Number(raw || 0) } });
      showToast(`${code} buy difference saved`);
      fetchData(true);
    } catch (err) {
      showToast(err.response?.data?.message || `Failed to update ${code} buy difference`, 'error');
    } finally {
      setCurrencyBuySaving((s) => ({ ...s, [code]: false }));
    }
  };

  if (loading) return <PageSpinner />;

  if (pageError)
    return (
      <div className="flex flex-col items-center justify-center min-h-96 gap-4 text-center">
        <div className="w-14 h-14 rounded-2xl bg-red-50 flex items-center justify-center text-red-400"><IconInfo /></div>
        <div>
          <p className="font-bold text-gray-800 text-lg">Could not load prices</p>
          <p className="text-sm text-gray-500 mt-1 max-w-sm">{pageError}</p>
        </div>
        <button onClick={() => fetchData()} className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-sm font-bold rounded-xl transition">
          Try Again
        </button>
      </div>
    );

  const gold = prices?.livePrices?.gold;
  const silver = prices?.livePrices?.silver;
  const currencies = prices?.livePrices?.currencies ?? {};
  const lastUpdated = prices?.livePrices?.lastUpdated
    ? new Date(prices.livePrices.lastUpdated).toLocaleString('en-PK', { dateStyle: 'medium', timeStyle: 'short' })
    : null;

  const goldBase24 = gold?.basePricePerTola_24k;
  const goldBase2385 = gold?.basePricePerTola_2385k;
  const silverBase = silver?.basePricePerTola;

  // Currency rows for the table
  const currencyRows = Object.entries(CURRENCY_META).map(([code, meta]) => ({
    code,
    meta,
    liveRate: currencies[code]?.liveRate ?? currencies[code]?.rate,
  }));

  return (
    <div className="space-y-8 pb-12 max-w-7xl mx-auto">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Price Management</h1>
          <p className="text-sm text-gray-500 mt-0.5">Live rates · Set sell & buy markups · Currency adjustments</p>
        </div>
        <div className="flex items-center gap-3">
          {lastUpdated && (
            <p className="text-xs text-gray-400 hidden sm:block">
              Last update: <span className="font-semibold text-gray-600">{lastUpdated}</span>
            </p>
          )}
          <button
            onClick={() => fetchData(true)}
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-sm font-semibold text-gray-700 shadow-sm transition disabled:opacity-50"
          >
            <IconRefresh spin={refreshing} />
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
        </div>
      </div>

      {/* ── 1. Live market prices ── */}
      <section>
        <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Live Market Prices</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          <PriceCard label="Gold 24 Karat" pkrTola={goldBase24} usdOz={gold?.priceUSD} subLabel="Pure 24K" icon={<IconGold />} colorClass="text-yellow-600" borderClass="border-yellow-200" bgClass="bg-gradient-to-br from-yellow-50 to-amber-50" />
          <PriceCard label="Gold 23.85 Karat" pkrTola={goldBase2385} usdOz={gold?.priceUSD != null ? gold.priceUSD * (23.85 / 24) : null} subLabel="Hallmark 23.85K" icon={<IconGold />} colorClass="text-amber-600" borderClass="border-amber-200" bgClass="bg-gradient-to-br from-amber-50 to-orange-50" />
          <PriceCard label="Silver 999" pkrTola={silverBase} usdOz={silver?.priceUSD} subLabel="Fine Silver" icon={<IconSilver />} colorClass="text-slate-500" borderClass="border-slate-200" bgClass="bg-gradient-to-br from-slate-50 to-gray-100" />
        </div>
      </section>

      {/* ── 2. Gold in all currencies ── */}
      {(goldBase24 != null || silverBase != null) && (
        <section>
          {goldBase24 != null && (
            <>
              <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Gold 24K in All Currencies (per tola)</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-6">
                {Object.entries(CURRENCY_META).map(([code, meta]) => {
                  const liveRate = currencies[code]?.liveRate ?? currencies[code]?.rate;
                  if (liveRate == null) return null;
                  return (
                    <div key={code} className="bg-white border border-yellow-100 rounded-2xl p-4 shadow-sm hover:shadow-md transition text-center">
                      <p className="text-2xl mb-1 leading-none">{meta.flag}</p>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">{code}</p>
                      <p className="text-lg font-bold text-gray-900 mt-1.5">{meta.symbol}{fmt(goldBase24 / liveRate, 2)}</p>
                      <p className="text-xs text-gray-400 mt-0.5">per tola</p>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {goldBase2385 != null && (
            <>
              <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Gold 23.85K in All Currencies (per tola)</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-6">
                {Object.entries(CURRENCY_META).map(([code, meta]) => {
                  const liveRate = currencies[code]?.liveRate ?? currencies[code]?.rate;
                  if (liveRate == null) return null;
                  return (
                    <div key={code} className="bg-white border border-amber-100 rounded-2xl p-4 shadow-sm hover:shadow-md transition text-center">
                      <p className="text-2xl mb-1 leading-none">{meta.flag}</p>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">{code}</p>
                      <p className="text-lg font-bold text-gray-900 mt-1.5">{meta.symbol}{fmt(goldBase2385 / liveRate, 2)}</p>
                      <p className="text-xs text-gray-400 mt-0.5">per tola</p>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {silverBase != null && (
            <>
              <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Silver 999 in All Currencies (per tola)</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {Object.entries(CURRENCY_META).map(([code, meta]) => {
                  const liveRate = currencies[code]?.liveRate ?? currencies[code]?.rate;
                  if (liveRate == null) return null;
                  return (
                    <div key={code} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm hover:shadow-md transition text-center">
                      <p className="text-2xl mb-1 leading-none">{meta.flag}</p>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">{code}</p>
                      <p className="text-lg font-bold text-gray-900 mt-1.5">{meta.symbol}{fmt(silverBase / liveRate, 2)}</p>
                      <p className="text-xs text-gray-400 mt-0.5">per tola</p>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </section>
      )}

      {/* ── 3. Current saved shop prices (SELL + BUY) ── */}
      {(gold?.myPrice_24k != null || gold?.myBuyPrice_24k != null) && (
        <section>
          <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Your Current Shop Prices (Saved)</p>

          <p className="text-xs font-semibold text-amber-600 uppercase tracking-widest mb-2 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />
            Sell Prices — Customer Buys
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
            {[
              { label: "24K — Sell Price", price: gold?.myPrice_24k, diff: gold?.diff_24k, live: goldBase24, grad: "from-yellow-50 to-amber-100", border: "border-yellow-200", text: "text-yellow-700" },
              { label: "23.85K — Sell Price", price: gold?.myPrice_2385k, diff: gold?.diff_2385k, live: goldBase2385, grad: "from-amber-50 to-orange-100", border: "border-amber-200", text: "text-amber-700" },
              { label: "Silver 999 — Sell Price", price: silver?.myPrice, diff: silver?.diff_silver, live: silverBase, grad: "from-slate-50 to-gray-100", border: "border-slate-200", text: "text-slate-700" },
            ].map(({ label, price, diff, live: lv, grad, border, text }) => (
              <div key={label} className={`bg-gradient-to-br ${grad} border ${border} rounded-2xl p-5`}>
                <p className={`text-xs font-bold uppercase tracking-widest ${text} mb-2`}>{label}</p>
                <p className="text-3xl font-bold text-gray-900">{price != null ? `PKR ${fmt(price)}` : "—"}</p>
                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                  <span className="text-gray-600">Live: <span className="font-semibold">PKR {fmt(lv)}</span></span>
                  <span className={`font-semibold ${diff > 0 ? "text-emerald-700" : diff < 0 ? "text-red-600" : "text-gray-500"}`}>
                    {diff === 0 ? "No markup" : `Markup: ${diff > 0 ? "+" : ""}PKR ${fmt(diff)}`}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <p className="text-xs font-semibold text-blue-600 uppercase tracking-widest mb-2 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-blue-400 inline-block" />
            Buy Prices — Customer Sells to Shop
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { label: "24K — Buy Price", price: gold?.myBuyPrice_24k, diff: gold?.buy_diff_24k, live: goldBase24, grad: "from-blue-50 to-sky-100", border: "border-blue-200", text: "text-blue-700" },
              { label: "23.85K — Buy Price", price: gold?.myBuyPrice_2385k, diff: gold?.buy_diff_2385k, live: goldBase2385, grad: "from-sky-50 to-blue-100", border: "border-sky-200", text: "text-sky-700" },
              { label: "Silver 999 — Buy Price", price: silver?.myBuyPrice, diff: silver?.buy_diff_silver, live: silverBase, grad: "from-cyan-50 to-blue-50", border: "border-cyan-200", text: "text-cyan-700" },
            ].map(({ label, price, diff, live: lv, grad, border, text }) => (
              <div key={label} className={`bg-gradient-to-br ${grad} border ${border} rounded-2xl p-5`}>
                <p className={`text-xs font-bold uppercase tracking-widest ${text} mb-2`}>{label}</p>
                <p className="text-3xl font-bold text-gray-900">{price != null ? `PKR ${fmt(price)}` : "—"}</p>
                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                  <span className="text-gray-600">Live: <span className="font-semibold">PKR {fmt(lv)}</span></span>
                  <span className={`font-semibold ${diff < 0 ? "text-red-600" : diff > 0 ? "text-emerald-700" : "text-gray-500"}`}>
                    {diff === 0 ? "No difference" : `Diff: ${diff > 0 ? "+" : ""}PKR ${fmt(diff)}`}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── 4. Set gold markup — SELL + BUY tabs ── */}
      <SectionCard
        icon={<span className="text-yellow-600"><IconGold /></span>}
        iconBg="bg-yellow-50 border border-yellow-100"
        title="Set Gold Price Markup"
        description="Set the sell price (what customers pay to buy gold) and the buy price (what shop pays when customers sell gold)."
      >
        <div className="mb-6">
          <PriceTypeTabs active={goldTab} onChange={setGoldTab} />
        </div>

        {goldTab === "sell" && (
          <>
            <div className="flex items-start gap-2 bg-amber-50 border border-amber-100 rounded-xl px-4 py-3 mb-5 text-xs text-amber-700 font-medium">
              <IconInfo />
              Sell price = what the customer pays when buying gold from you. Saving notifies all active shop admins.
            </div>
            <form onSubmit={handleGoldSellSave}>
              <div className="flex flex-wrap gap-6">
                <DiffField label="24K Sell Difference (PKR / tola)" value={goldSellForm.diff_24k} onChange={(v) => setGoldSellForm((f) => ({ ...f, diff_24k: v }))} livePrice={goldBase24} error={goldSellErrors.diff_24k} accentColor="amber" />
                <DiffField label="23.85K Sell Difference (PKR / tola)" value={goldSellForm.diff_2385k} onChange={(v) => setGoldSellForm((f) => ({ ...f, diff_2385k: v }))} livePrice={goldBase2385} error={goldSellErrors.diff_2385k} accentColor="amber" />
              </div>
              <div className="mt-6 flex items-center gap-3 flex-wrap">
                <button type="submit" disabled={goldSellSaving} className="px-7 py-3 bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white font-bold text-sm rounded-xl shadow-sm transition">
                  {goldSellSaving ? "Saving…" : "Save Gold Sell Prices"}
                </button>
                <button type="button" onClick={() => { setGoldSellForm({ diff_24k: "", diff_2385k: "" }); setGoldSellErrors({}); }} className="px-5 py-3 border border-gray-200 hover:bg-gray-50 text-gray-600 font-semibold text-sm rounded-xl transition">
                  Reset to 0
                </button>
              </div>
            </form>
          </>
        )}

        {goldTab === "buy" && (
          <>
            <div className="flex items-start gap-2 bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 mb-5 text-xs text-blue-700 font-medium">
              <IconInfo />
              Buy price = what your shop pays when a customer sells gold to you. Usually a negative difference (below market). Saving notifies all active shop admins.
            </div>
            <form onSubmit={handleGoldBuySave}>
              <div className="flex flex-wrap gap-6">
                <DiffField label="24K Buy Difference (PKR / tola)" value={goldBuyForm.buy_diff_24k} onChange={(v) => setGoldBuyForm((f) => ({ ...f, buy_diff_24k: v }))} livePrice={goldBase24} error={goldBuyErrors.buy_diff_24k} accentColor="blue" />
                <DiffField label="23.85K Buy Difference (PKR / tola)" value={goldBuyForm.buy_diff_2385k} onChange={(v) => setGoldBuyForm((f) => ({ ...f, buy_diff_2385k: v }))} livePrice={goldBase2385} error={goldBuyErrors.buy_diff_2385k} accentColor="blue" />
              </div>
              <div className="mt-6 flex items-center gap-3 flex-wrap">
                <button type="submit" disabled={goldBuySaving} className="px-7 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold text-sm rounded-xl shadow-sm transition">
                  {goldBuySaving ? "Saving…" : "Save Gold Buy Prices"}
                </button>
                <button type="button" onClick={() => { setGoldBuyForm({ buy_diff_24k: "", buy_diff_2385k: "" }); setGoldBuyErrors({}); }} className="px-5 py-3 border border-gray-200 hover:bg-gray-50 text-gray-600 font-semibold text-sm rounded-xl transition">
                  Reset to 0
                </button>
              </div>
            </form>
          </>
        )}
      </SectionCard>

      {/* ── 5. Set silver markup — SELL + BUY tabs ── */}
      <SectionCard
        icon={<span className="text-slate-500"><IconSilver /></span>}
        iconBg="bg-slate-50 border border-slate-200"
        title="Set Silver Price Markup"
        description="Set the sell price (what customers pay to buy silver) and the buy price (what shop pays when customers sell silver)."
      >
        <div className="mb-6">
          <PriceTypeTabs active={silverTab} onChange={setSilverTab} />
        </div>

        {silverTab === "sell" && (
          <>
            <div className="flex items-start gap-2 bg-amber-50 border border-amber-100 rounded-xl px-4 py-3 mb-5 text-xs text-amber-700 font-medium">
              <IconInfo />
              Sell price = what the customer pays when buying silver from you. Saving notifies all active shop admins.
            </div>
            <form onSubmit={handleSilverSellSave}>
              <div className="flex flex-wrap gap-6">
                <DiffField label="Silver Sell Difference (PKR / tola)" value={silverSellInput} onChange={(v) => { setSilverSellInput(v); if (silverSellError) setSilverSellError(""); }} livePrice={silverBase} error={silverSellError} accentColor="amber" />
              </div>
              <div className="mt-6 flex items-center gap-3 flex-wrap">
                <button type="submit" disabled={silverSellSaving} className="px-7 py-3 bg-slate-700 hover:bg-slate-800 disabled:opacity-60 text-white font-bold text-sm rounded-xl shadow-sm transition">
                  {silverSellSaving ? "Saving…" : "Save Silver Sell Price"}
                </button>
                <button type="button" onClick={() => { setSilverSellInput(""); setSilverSellError(""); }} className="px-5 py-3 border border-gray-200 hover:bg-gray-50 text-gray-600 font-semibold text-sm rounded-xl transition">
                  Reset to 0
                </button>
              </div>
            </form>
          </>
        )}

        {silverTab === "buy" && (
          <>
            <div className="flex items-start gap-2 bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 mb-5 text-xs text-blue-700 font-medium">
              <IconInfo />
              Buy price = what your shop pays when a customer sells silver to you. Usually a negative difference (below market). Saving notifies all active shop admins.
            </div>
            <form onSubmit={handleSilverBuySave}>
              <div className="flex flex-wrap gap-6">
                <DiffField label="Silver Buy Difference (PKR / tola)" value={silverBuyInput} onChange={(v) => { setSilverBuyInput(v); if (silverBuyError) setSilverBuyError(""); }} livePrice={silverBase} error={silverBuyError} accentColor="blue" />
              </div>
              <div className="mt-6 flex items-center gap-3 flex-wrap">
                <button type="submit" disabled={silverBuySaving} className="px-7 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold text-sm rounded-xl shadow-sm transition">
                  {silverBuySaving ? "Saving…" : "Save Silver Buy Price"}
                </button>
                <button type="button" onClick={() => { setSilverBuyInput(""); setSilverBuyError(""); }} className="px-5 py-3 border border-gray-200 hover:bg-gray-50 text-gray-600 font-semibold text-sm rounded-xl transition">
                  Reset to 0
                </button>
              </div>
            </form>
          </>
        )}
      </SectionCard>

      {/* ── 6. Currency exchange rates — SELL + BUY tabs ── */}
      <section className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-100">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 shrink-0"><IconCurrency /></div>
            <div className="flex-1">
              <h2 className="text-base font-bold text-gray-900">Currency Exchange Rates</h2>
              <p className="text-sm text-gray-500 mt-0.5">Live interbank rates · Set sell & buy differences separately.</p>
            </div>
            <div className="shrink-0">
              <PriceTypeTabs active={currencyTab} onChange={setCurrencyTab} />
            </div>
          </div>
        </div>

        {/* ── Currency SELL tab ── */}
        {currencyTab === "sell" && (
          <>
            <div className="px-6 py-3 bg-amber-50 border-b border-amber-100">
              <p className="text-xs text-amber-700 font-medium flex items-center gap-1.5">
                <IconInfo />
                Sell rate = the rate at which customers buy foreign currency from you (customer pays this rate).
              </p>
            </div>
            {/* Desktop */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    {["Currency", "Live Rate (PKR)", "Sell Difference", "Your Sell Rate (PKR)", "Gold 24K / tola", "Action"].map((h) => (
                      <th key={h} className="text-left px-5 py-3.5 text-xs font-bold uppercase tracking-widest text-gray-400 whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {currencyRows.map(({ code, meta, liveRate }) => (
                    <CurrencyTableRow
                      key={code}
                      code={code}
                      meta={meta}
                      liveRate={liveRate}
                      goldPKR_24k={goldBase24}
                      inputVal={currencySellForm[code] ?? ""}
                      accentColor="amber"
                      error={currencySellErrors[code]}
                      saving={currencySellSaving[code]}
                      onInputChange={(v) => {
                        setCurrencySellForm((f) => ({ ...f, [code]: v }));
                        if (currencySellErrors[code]) setCurrencySellErrors((e) => ({ ...e, [code]: "" }));
                      }}
                      onSave={() => handleCurrencySellSave(code)}
                      rateLabel="sell"
                    />
                  ))}
                </tbody>
              </table>
            </div>
            {/* Mobile */}
            <div className="md:hidden divide-y divide-gray-100">
              {currencyRows.map(({ code, meta, liveRate }) => (
                <CurrencyMobileRow
                  key={code}
                  code={code}
                  meta={meta}
                  liveRate={liveRate}
                  goldPKR_24k={goldBase24}
                  inputVal={currencySellForm[code] ?? ""}
                  accentColor="amber"
                  saving={currencySellSaving[code]}
                  onInputChange={(v) => setCurrencySellForm((f) => ({ ...f, [code]: v }))}
                  onSave={() => handleCurrencySellSave(code)}
                  rateLabel="sell"
                />
              ))}
            </div>
          </>
        )}

        {/* ── Currency BUY tab ── */}
        {currencyTab === "buy" && (
          <>
            <div className="px-6 py-3 bg-blue-50 border-b border-blue-100">
              <p className="text-xs text-blue-700 font-medium flex items-center gap-1.5">
                <IconInfo />
                Buy rate = the rate at which your shop buys foreign currency from customers (shop pays this rate to customer). Usually lower than the sell rate.
              </p>
            </div>
            {/* Desktop */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    {["Currency", "Live Rate (PKR)", "Buy Difference", "Your Buy Rate (PKR)", "Gold 24K / tola", "Action"].map((h) => (
                      <th key={h} className="text-left px-5 py-3.5 text-xs font-bold uppercase tracking-widest text-gray-400 whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {currencyRows.map(({ code, meta, liveRate }) => (
                    <CurrencyTableRow
                      key={code}
                      code={code}
                      meta={meta}
                      liveRate={liveRate}
                      goldPKR_24k={goldBase24}
                      inputVal={currencyBuyForm[code] ?? ""}
                      accentColor="blue"
                      error={currencyBuyErrors[code]}
                      saving={currencyBuySaving[code]}
                      onInputChange={(v) => {
                        setCurrencyBuyForm((f) => ({ ...f, [code]: v }));
                        if (currencyBuyErrors[code]) setCurrencyBuyErrors((e) => ({ ...e, [code]: "" }));
                      }}
                      onSave={() => handleCurrencyBuySave(code)}
                      rateLabel="buy"
                    />
                  ))}
                </tbody>
              </table>
            </div>
            {/* Mobile */}
            <div className="md:hidden divide-y divide-gray-100">
              {currencyRows.map(({ code, meta, liveRate }) => (
                <CurrencyMobileRow
                  key={code}
                  code={code}
                  meta={meta}
                  liveRate={liveRate}
                  goldPKR_24k={goldBase24}
                  inputVal={currencyBuyForm[code] ?? ""}
                  accentColor="blue"
                  saving={currencyBuySaving[code]}
                  onInputChange={(v) => setCurrencyBuyForm((f) => ({ ...f, [code]: v }))}
                  onSave={() => handleCurrencyBuySave(code)}
                  rateLabel="buy"
                />
              ))}
            </div>
          </>
        )}
      </section>

      <Toast msg={toast.msg} type={toast.type} onClose={() => setToast({ msg: '', type: 'success' })} />
    </div>
  );
}