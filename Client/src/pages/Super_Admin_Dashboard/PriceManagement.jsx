// pages/super-admin/price-management.jsx
import { useState, useEffect, useCallback } from "react";
import * as saAPI from "../../services/superAdminApi";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmt = (n, digits = 0) =>
  n != null && !isNaN(n)
    ? Number(n).toLocaleString("en-PK", {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      })
    : "—";

// Allow digits, one leading minus, one decimal point only
const sanitiseDiff = (raw) => {
  let v = raw.replace(/[^0-9.\-]/g, "");
  if (v.indexOf("-") > 0) v = v.replace(/-/g, "");
  else if ((v.match(/-/g) || []).length > 1) v = "-" + v.replace(/-/g, "");
  const parts = v.split(".");
  if (parts.length > 2) v = parts[0] + "." + parts.slice(1).join("");
  return v;
};

const CURRENCY_META = {
  USD: { name: "US Dollar",     symbol: "$",   flag: "🇺🇸" },
  SAR: { name: "Saudi Riyal",   symbol: "﷼",   flag: "🇸🇦" },
  AED: { name: "UAE Dirham",    symbol: "د.إ", flag: "🇦🇪" },
  EUR: { name: "Euro",          symbol: "€",   flag: "🇪🇺" },
  GBP: { name: "British Pound", symbol: "£",   flag: "🇬🇧" },
};

// ─── Icons ────────────────────────────────────────────────────────────────────

const IconRefresh = ({ spin }) => (
  <svg className={`w-4 h-4 ${spin ? "animate-spin" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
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
const IconCheck = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
  </svg>
);
const IconAlert = () => (
  <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
  </svg>
);
const IconInfo = () => (
  <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

// ─── Toast ────────────────────────────────────────────────────────────────────

function Toast({ msg, type, onClose }) {
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(onClose, 4000);
    return () => clearTimeout(t);
  }, [msg, onClose]);
  if (!msg) return null;
  return (
    <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl text-sm font-semibold
      ${type === "error" ? "bg-red-600 text-white" : "bg-emerald-600 text-white"}`}>
      {type === "error" ? <IconAlert /> : <IconCheck />}
      {msg}
      <button onClick={onClose} className="ml-1 opacity-70 hover:opacity-100 text-lg leading-none">×</button>
    </div>
  );
}

// ─── Spinner ──────────────────────────────────────────────────────────────────

function PageSpinner() {
  return (
    <div className="flex items-center justify-center min-h-96 gap-4">
      <div className="relative w-10 h-10">
        <div className="absolute inset-0 rounded-full border-2 border-gold-100" />
        <div className="absolute inset-0 rounded-full border-2 border-t-gold-500 animate-spin" />
      </div>
      <span className="text-gray-500 text-sm font-medium">Loading live prices…</span>
    </div>
  );
}

// ─── Live price card ──────────────────────────────────────────────────────────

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

// ─── Diff input with live preview ────────────────────────────────────────────

function DiffField({ label, value, onChange, livePrice, error }) {
  const numVal = parseFloat(value) || 0;
  const preview = livePrice != null ? livePrice + numVal : null;
  const isNonZero = value !== "" && numVal !== 0;

  return (
    <div className="flex flex-col gap-2 flex-1 min-w-60 max-w-xs">
      <label className="text-xs font-bold uppercase tracking-widest text-gray-500">{label}</label>
      <div className={`relative flex items-center rounded-xl border-2 bg-white transition-colors
        ${error ? "border-red-400" : isNonZero ? "border-gold-400" : "border-gray-200 focus-within:border-gold-400"}`}>
        <span className="absolute left-3 text-xs font-bold text-gray-400 select-none pointer-events-none">PKR</span>
        <input
          type="text"
          inputMode="decimal"
          value={value}
          onChange={(e) => onChange(sanitiseDiff(e.target.value))}
          placeholder="0  (no markup)"
          className="w-full pl-12 pr-4 py-3 bg-transparent text-base font-bold text-gray-900 focus:outline-none rounded-xl placeholder-gray-300"
        />
        {isNonZero && (
          <span className={`absolute right-3 text-xs font-bold px-2 py-0.5 rounded-full shrink-0
            ${numVal > 0 ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-600"}`}>
            {numVal > 0 ? `+${fmt(numVal)}` : fmt(numVal)}
          </span>
        )}
      </div>
      {error && <p className="text-xs text-red-500 flex items-center gap-1"><IconAlert />{error}</p>}
      <div className="bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 space-y-1.5 text-xs">
        <div className="flex justify-between text-gray-500">
          <span>Live market</span>
          <span className="font-semibold text-gray-700">{livePrice != null ? `PKR ${fmt(livePrice)}` : "—"}</span>
        </div>
        <div className="flex justify-between text-gray-500">
          <span>Your markup</span>
          <span className={`font-semibold ${numVal > 0 ? "text-emerald-600" : numVal < 0 ? "text-red-500" : "text-gray-400"}`}>
            {value === "" || numVal === 0 ? "PKR 0" : `${numVal > 0 ? "+" : ""}PKR ${fmt(numVal)}`}
          </span>
        </div>
        <div className="border-t border-gray-200 pt-1.5 flex justify-between">
          <span className="font-bold text-gray-700">Your shop price</span>
          <span className={`font-bold text-sm ${isNonZero ? "text-gold-600" : "text-gray-800"}`}>
            {preview != null ? `PKR ${fmt(preview)}` : "—"}
          </span>
        </div>
      </div>
    </div>
  );
}

// ─── Section wrapper ──────────────────────────────────────────────────────────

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

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function PriceManagement() {
  const [prices, setPrices]       = useState(null);
  const [loading, setLoading]     = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pageError, setPageError] = useState("");

  // Gold form — 24K + 23.85K only
  const [goldForm, setGoldForm]     = useState({ diff_24k: "", diff_2385k: "" });
  const [goldErrors, setGoldErrors] = useState({});
  const [goldSaving, setGoldSaving] = useState(false);

  // Silver form — separate
  const [silverDiffInput, setSilverDiffInput]   = useState("");
  const [silverDiffError, setSilverDiffError]   = useState("");
  const [silverSaving, setSilverSaving]         = useState(false);

  // Currency form
  const [currencyForm, setCurrencyForm]       = useState({});
  const [currencyErrors, setCurrencyErrors]   = useState({});
  const [currencySaving, setCurrencySaving]   = useState({});

  const [toast, setToast] = useState({ msg: "", type: "success" });
  const showToast = (msg, type = "success") => setToast({ msg, type });

  // ── Fetch ──────────────────────────────────────────────────────────────────
  const fetchPrices = useCallback(async (isRefresh = false) => {
    setPageError("");
    isRefresh ? setRefreshing(true) : setLoading(true);
    try {
      const res = await saAPI.getAllPrices();
      const { adjusted } = res.data;
      setPrices(res.data);

      // Seed gold form
      const d24   = adjusted?.gold?.diff_24k;
      const d2385 = adjusted?.gold?.diff_2385k;
      setGoldForm({
        diff_24k:  d24   != null && d24   !== 0 ? d24.toString()   : "",
        diff_2385k: d2385 != null && d2385 !== 0 ? d2385.toString() : "",
      });

      // Seed silver form
      const sDiff = adjusted?.silver?.diff_silver;
      setSilverDiffInput(sDiff != null && sDiff !== 0 ? sDiff.toString() : "");

      // Seed currency form
      const initCurr = {};
      Object.keys(CURRENCY_META).forEach((code) => {
        const d = adjusted?.currencies?.[code]?.difference;
        initCurr[code] = d != null && d !== 0 ? d.toString() : "";
      });
      setCurrencyForm(initCurr);
    } catch (err) {
      setPageError(err.response?.data?.message || "Failed to load prices. Is the backend running?");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchPrices(); }, [fetchPrices]);

  // ── Save gold (24K + 23.85K) ───────────────────────────────────────────────
  const validateGold = () => {
    const errs = {};
    if (goldForm.diff_24k   !== "" && isNaN(Number(goldForm.diff_24k)))   errs.diff_24k   = "Enter a valid number";
    if (goldForm.diff_2385k !== "" && isNaN(Number(goldForm.diff_2385k))) errs.diff_2385k = "Enter a valid number";
    setGoldErrors(errs);
    return !Object.keys(errs).length;
  };

  const handleGoldUpdate = async (e) => {
    e.preventDefault();
    if (!validateGold()) return;
    setGoldSaving(true);
    try {
      await saAPI.updatePriceDifference({
        diff_24k:  Number(goldForm.diff_24k  || 0),
        diff_2385k: Number(goldForm.diff_2385k || 0),
      });
      showToast("Gold prices saved. All shop admins notified.");
      fetchPrices(true);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to save gold prices.", "error");
    } finally {
      setGoldSaving(false);
    }
  };

  // ── Save silver (separate) ─────────────────────────────────────────────────
  const handleSilverUpdate = async (e) => {
    e.preventDefault();
    if (silverDiffInput !== "" && isNaN(Number(silverDiffInput))) {
      setSilverDiffError("Enter a valid number");
      return;
    }
    setSilverDiffError("");
    setSilverSaving(true);
    try {
      await saAPI.updateSilverPriceDifference({
        diff_silver: Number(silverDiffInput || 0),
      });
      showToast("Silver price saved. All shop admins notified.");
      fetchPrices(true);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to save silver price.", "error");
    } finally {
      setSilverSaving(false);
    }
  };

  // ── Save currency ──────────────────────────────────────────────────────────
  const handleCurrencyUpdate = async (code) => {
    const raw = currencyForm[code] ?? "";
    if (raw !== "" && isNaN(Number(raw))) {
      setCurrencyErrors((e) => ({ ...e, [code]: "Enter a valid number" }));
      return;
    }
    setCurrencyErrors((e) => ({ ...e, [code]: "" }));
    setCurrencySaving((s) => ({ ...s, [code]: true }));
    try {
      await saAPI.updateCurrency(code, { difference: Number(raw || 0) });
      showToast(`${code} rate updated.`);
      fetchPrices(true);
    } catch (err) {
      showToast(err.response?.data?.message || `Failed to update ${code}.`, "error");
    } finally {
      setCurrencySaving((s) => ({ ...s, [code]: false }));
    }
  };

  // ── Derived display values ─────────────────────────────────────────────────
  const live     = prices?.live;
  const adjusted = prices?.adjusted;

  const goldUSD_oz      = live?.gold?.priceUSD;
  const goldPKR_24k     = live?.gold?.pricePerTolaPKR;
  // 23.85K derived — backend now sends price2385PerTolaPKR if available, otherwise derive
  const goldPKR_2385k   = live?.gold?.price2385PerTolaPKR
    ?? (goldPKR_24k != null ? Math.round(goldPKR_24k * (23.85 / 24)) : null);
  const gold2385_usd_oz = goldUSD_oz != null ? goldUSD_oz * (23.85 / 24) : null;

  const silverUSD_oz = live?.silver?.priceUSD;
  const silverPKR    = live?.silver?.pricePerTolaPKR;

  // Saved shop prices
  const adj_diff_24k   = adjusted?.gold?.diff_24k   ?? 0;
  const adj_diff_2385k = adjusted?.gold?.diff_2385k ?? 0;
  const adj_diff_silver = adjusted?.silver?.diff_silver ?? 0;

  const adjPrice_24k    = goldPKR_24k  != null ? goldPKR_24k  + adj_diff_24k   : null;
  const adjPrice_2385k  = goldPKR_2385k != null ? goldPKR_2385k + adj_diff_2385k : null;
  const adjPrice_silver = silverPKR    != null ? silverPKR    + adj_diff_silver : null;

  // Currency rows
 const currencyRows = Object.entries(CURRENCY_META).map(([code, meta]) => {
  const saved      = adjusted?.currencies?.[code];
  const liveRate   = live?.currencies?.[code]?.rate ?? null; // ← ALWAYS use live, never DB
  const difference = saved?.difference ?? 0;
  const adjRate    = liveRate != null ? liveRate + difference : null;
  return { code, meta, liveRate, difference, adjRate };
});

  const lastUpdated = live?.timestamp
    ? new Date(live.timestamp).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" })
    : null;

  // ── Render guards ──────────────────────────────────────────────────────────
  if (loading) return <PageSpinner />;

  if (pageError)
    return (
      <div className="flex flex-col items-center justify-center min-h-96 gap-4 text-center">
        <div className="w-14 h-14 rounded-2xl bg-red-50 flex items-center justify-center text-red-400"><IconAlert /></div>
        <div>
          <p className="font-bold text-gray-800 text-lg">Could not load prices</p>
          <p className="text-sm text-gray-500 mt-1 max-w-sm">{pageError}</p>
        </div>
        <button onClick={() => fetchPrices()} className="px-5 py-2.5 bg-gold-500 hover:bg-gold-600 text-white text-sm font-bold rounded-xl transition">
          Try Again
        </button>
      </div>
    );

  // ── UI ─────────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-8 pb-12 max-w-7xl">

      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Price Management</h1>
          <p className="text-sm text-gray-500 mt-0.5">Live rates · Set your markup · Currency adjustments</p>
        </div>
        <div className="flex items-center gap-3">
          {lastUpdated && (
            <p className="text-xs text-gray-400 hidden sm:block">
              Last update: <span className="font-semibold text-gray-600">{lastUpdated}</span>
            </p>
          )}
          <button
            onClick={() => fetchPrices(true)}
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
          <PriceCard label="Gold 24 Karat"    pkrTola={goldPKR_24k}  usdOz={goldUSD_oz}     subLabel="Pure 24K"       icon={<IconGold />}   colorClass="text-yellow-600" borderClass="border-yellow-200" bgClass="bg-gradient-to-br from-yellow-50 to-amber-50" />
          <PriceCard label="Gold 23.85 Karat" pkrTola={goldPKR_2385k} usdOz={gold2385_usd_oz} subLabel="Hallmark 23.85K" icon={<IconGold />}   colorClass="text-amber-600"  borderClass="border-amber-200"  bgClass="bg-gradient-to-br from-amber-50 to-orange-50" />
          <PriceCard label="Silver 999"       pkrTola={silverPKR}    usdOz={silverUSD_oz}   subLabel="Fine Silver"    icon={<IconSilver />} colorClass="text-slate-500"  borderClass="border-slate-200"  bgClass="bg-gradient-to-br from-slate-50 to-gray-100" />
        </div>
      </section>

      {/* ── 2. Gold in all currencies ── */}
   {(goldPKR_24k != null || silverPKR != null) && (
  <section>

    {/* Gold 24K */}
    {goldPKR_24k != null && (
      <>
        <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">
          Gold 24K in All Currencies (per tola)
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-6">
          {Object.entries(CURRENCY_META).map(([code, meta]) => {
            const liveRate = live?.currencies?.[code]?.rate;
            if (liveRate == null) return null;
            const inForeign = goldPKR_24k / liveRate;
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
    {goldPKR_2385k != null && (
      <>
        <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">
          Gold 23.85K in All Currencies (per tola)
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-6">
          {Object.entries(CURRENCY_META).map(([code, meta]) => {
            const liveRate = live?.currencies?.[code]?.rate;
            if (liveRate == null) return null;
            const inForeign = goldPKR_2385k / liveRate;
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
    {silverPKR != null && (
      <>
        <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">
          Silver 999 in All Currencies (per tola)
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {Object.entries(CURRENCY_META).map(([code, meta]) => {
            const liveRate = live?.currencies?.[code]?.rate;
            if (liveRate == null) return null;
            const inForeign = silverPKR / liveRate;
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
      {/* ── 3. Your current saved shop prices ── */}
      {(adjPrice_24k != null || adjPrice_2385k != null || adjPrice_silver != null) && (
        <section>
          <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Your Current Shop Prices (Saved)</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { label: "24K — Your Price",        price: adjPrice_24k,    diff: adj_diff_24k,    live: goldPKR_24k,  grad: "from-yellow-50 to-amber-100", border: "border-yellow-200", text: "text-yellow-700" },
              { label: "23.85K — Your Price",      price: adjPrice_2385k,  diff: adj_diff_2385k,  live: goldPKR_2385k, grad: "from-amber-50 to-orange-100",  border: "border-amber-200",  text: "text-amber-700"  },
              { label: "Silver 999 — Your Price",  price: adjPrice_silver, diff: adj_diff_silver, live: silverPKR,    grad: "from-slate-50 to-gray-100",    border: "border-slate-200",  text: "text-slate-700"  },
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
        </section>
      )}

      {/* ── 4. Set gold markup (24K + 23.85K) ── */}
      <SectionCard
        icon={<span className="text-yellow-600"><IconGold /></span>}
        iconBg="bg-yellow-50 border border-yellow-100"
        title="Set Gold Price Markup"
        description="Enter your profit per tola above/below live market rate. Leave blank or enter 0 for no markup."
      >
        <div className="flex items-start gap-2 bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 mb-6 text-xs text-blue-700 font-medium">
          <IconInfo />
          Saving notifies all active shop admins with the new price.
        </div>
        <form onSubmit={handleGoldUpdate}>
          <div className="flex flex-wrap gap-6">
            <DiffField
              label="24K Difference (PKR / tola)"
              value={goldForm.diff_24k}
              onChange={(v) => setGoldForm((f) => ({ ...f, diff_24k: v }))}
              livePrice={goldPKR_24k}
              error={goldErrors.diff_24k}
            />
            <DiffField
              label="23.85K Difference (PKR / tola)"
              value={goldForm.diff_2385k}
              onChange={(v) => setGoldForm((f) => ({ ...f, diff_2385k: v }))}
              livePrice={goldPKR_2385k}
              error={goldErrors.diff_2385k}
            />
          </div>
          <div className="mt-6 flex items-center gap-3 flex-wrap">
            <button
              type="submit"
              disabled={goldSaving}
              className="px-7 py-3 bg-gold-500 hover:bg-gold-600 disabled:opacity-60 text-white font-bold text-sm rounded-xl shadow-sm transition"
            >
              {goldSaving ? "Saving…" : "Save Gold Prices"}
            </button>
            <button
              type="button"
              onClick={() => { setGoldForm({ diff_24k: "", diff_2385k: "" }); setGoldErrors({}); }}
              className="px-5 py-3 border border-gray-200 hover:bg-gray-50 text-gray-600 font-semibold text-sm rounded-xl transition"
            >
              Reset to 0
            </button>
          </div>
        </form>
      </SectionCard>

      {/* ── 5. Set silver markup (separate section + separate button) ── */}
      <SectionCard
        icon={<span className="text-slate-500"><IconSilver /></span>}
        iconBg="bg-slate-50 border border-slate-200"
        title="Set Silver Price Markup"
        description="Enter your profit per tola above/below the live silver market rate. Leave blank or enter 0 for no markup."
      >
        <div className="flex items-start gap-2 bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 mb-6 text-xs text-blue-700 font-medium">
          <IconInfo />
          Saving notifies all active shop admins with the new silver price.
        </div>
        <form onSubmit={handleSilverUpdate}>
          <div className="flex flex-wrap gap-6">
            <DiffField
              label="Silver Difference (PKR / tola)"
              value={silverDiffInput}
              onChange={(v) => { setSilverDiffInput(v); if (silverDiffError) setSilverDiffError(""); }}
              livePrice={silverPKR}
              error={silverDiffError}
            />
          </div>
          <div className="mt-6 flex items-center gap-3 flex-wrap">
            <button
              type="submit"
              disabled={silverSaving}
              className="px-7 py-3 bg-slate-700 hover:bg-slate-800 disabled:opacity-60 text-white font-bold text-sm rounded-xl shadow-sm transition"
            >
              {silverSaving ? "Saving…" : "Save Silver Price"}
            </button>
            <button
              type="button"
              onClick={() => { setSilverDiffInput(""); setSilverDiffError(""); }}
              className="px-5 py-3 border border-gray-200 hover:bg-gray-50 text-gray-600 font-semibold text-sm rounded-xl transition"
            >
              Reset to 0
            </button>
          </div>
        </form>
      </SectionCard>

      {/* ── 6. Currency exchange rates ── */}
      <section className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-100">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 shrink-0"><IconCurrency /></div>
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
                {["Currency", "Live Rate (PKR)", "Your Difference", "Your Rate (PKR)", "Gold 24K / tola", "Action"].map((h) => (
                  <th key={h} className="text-left px-5 py-3.5 text-xs font-bold uppercase tracking-widest text-gray-400 whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {currencyRows.map(({ code, meta, liveRate }) => {
                const inputVal  = currencyForm[code] ?? "";
                const numInput  = parseFloat(inputVal) || 0;
                const previewRate = liveRate != null ? liveRate + numInput : null;
                const goldInCurr  = goldPKR_24k != null && previewRate ? goldPKR_24k / previewRate : null;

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
                      <p className="font-mono font-semibold text-gray-800">{liveRate != null ? `PKR ${fmt(liveRate, 2)}` : "—"}</p>
                      <p className="text-xs text-gray-400">1 {code} = PKR</p>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-col gap-1">
                        <div className={`relative flex items-center rounded-xl border-2 bg-white transition-colors w-40
                          ${currencyErrors[code] ? "border-red-400" : numInput !== 0 ? "border-gold-400" : "border-gray-200 focus-within:border-gold-400"}`}>
                          <span className="absolute left-3 text-xs text-gray-400 font-semibold select-none pointer-events-none">PKR</span>
                          <input
                            type="text"
                            inputMode="decimal"
                            placeholder="0"
                            value={inputVal}
                            onChange={(e) => {
                              const v = sanitiseDiff(e.target.value);
                              setCurrencyForm((f) => ({ ...f, [code]: v }));
                              if (currencyErrors[code]) setCurrencyErrors((er) => ({ ...er, [code]: "" }));
                            }}
                            className="w-full pl-11 pr-3 py-2.5 bg-transparent text-sm font-bold text-gray-900 focus:outline-none rounded-xl placeholder-gray-300"
                          />
                        </div>
                        {currencyErrors[code] && (
                          <p className="text-xs text-red-500 flex items-center gap-1"><IconAlert />{currencyErrors[code]}</p>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <p className={`font-mono font-bold ${numInput !== 0 ? "text-gold-600" : "text-gray-700"}`}>
                        {previewRate != null ? `PKR ${fmt(previewRate, 2)}` : "—"}
                      </p>
                      {numInput !== 0 && (
                        <p className={`text-xs font-semibold mt-0.5 ${numInput > 0 ? "text-emerald-600" : "text-red-500"}`}>
                          {numInput > 0 ? "+" : ""}PKR {fmt(numInput, 2)}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-gray-800">{goldInCurr != null ? `${meta.symbol}${fmt(goldInCurr, 2)}` : "—"}</p>
                      <p className="text-xs text-gray-400">at your rate</p>
                    </td>
                    <td className="px-5 py-4">
                      <button
                        onClick={() => handleCurrencyUpdate(code)}
                        disabled={currencySaving[code]}
                        className="px-5 py-2 bg-gray-900 hover:bg-gray-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition"
                      >
                        {currencySaving[code] ? "Saving…" : "Update"}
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
          {currencyRows.map(({ code, meta, liveRate }) => {
            const inputVal    = currencyForm[code] ?? "";
            const numInput    = parseFloat(inputVal) || 0;
            const previewRate = liveRate != null ? liveRate + numInput : null;
            const goldInCurr  = goldPKR_24k != null && previewRate ? goldPKR_24k / previewRate : null;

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
                    <p className="font-mono font-bold text-gray-800">{liveRate != null ? `PKR ${fmt(liveRate, 2)}` : "—"}</p>
                    <p className="text-xs text-gray-400">live rate</p>
                  </div>
                </div>
                <div className="flex gap-3 items-end">
                  <div className="flex-1">
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-widest block mb-1">Your Difference</label>
                    <div className={`relative flex items-center rounded-xl border-2 bg-white transition-colors
                      ${numInput !== 0 ? "border-gold-400" : "border-gray-200 focus-within:border-gold-400"}`}>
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
                    onClick={() => handleCurrencyUpdate(code)}
                    disabled={currencySaving[code]}
                    className="px-4 py-2.5 bg-gray-900 hover:bg-gray-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition"
                  >
                    {currencySaving[code] ? "…" : "Save"}
                  </button>
                </div>
                {previewRate != null && (
                  <div className="flex justify-between text-xs">
                    <span className={`font-bold ${numInput !== 0 ? "text-gold-600" : "text-gray-500"}`}>
                      Your rate: PKR {fmt(previewRate, 2)}{numInput !== 0 && ` (${numInput > 0 ? "+" : ""}${fmt(numInput, 2)})`}
                    </span>
                    {goldInCurr != null && <span className="text-gray-500">Gold: {meta.symbol}{fmt(goldInCurr, 2)}/tola</span>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <Toast msg={toast.msg} type={toast.type} onClose={() => setToast({ msg: "", type: "success" })} />
    </div>
  );
}