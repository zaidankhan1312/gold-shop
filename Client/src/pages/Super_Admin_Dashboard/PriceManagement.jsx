// pages/super-admin/price-management.jsx
import { useState, useEffect, useCallback } from "react";
import * as saAPI from "../../services/superAdminApi";
import { useLivePrices } from "../../hooks/useLivePrices";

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
  USD: { name: "US Dollar", symbol: "$", flag: "🇺🇸" },
  SAR: { name: "Saudi Riyal", symbol: "﷼", flag: "🇸🇦" },
  AED: { name: "UAE Dirham", symbol: "د.إ", flag: "🇦🇪" },
  EUR: { name: "Euro", symbol: "€", flag: "🇪🇺" },
  GBP: { name: "British Pound", symbol: "£", flag: "🇬🇧" },
};

// ─── Icons ────────────────────────────────────────────────────────────────────

const IconRefresh = ({ spin }) => (
  <svg
    className={`w-4 h-4 ${spin ? "animate-spin" : ""}`}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
    />
  </svg>
);
const IconGold = () => (
  <svg
    className="w-5 h-5"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={1.8}
  >
    <circle cx="12" cy="12" r="9" />
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M12 7v10M9.5 9.5 12 7l2.5 2.5M9.5 14.5 12 17l2.5-2.5"
    />
  </svg>
);
const IconSilver = () => (
  <svg
    className="w-5 h-5"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={1.8}
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M20 7l-8-4-8 4m16 0-8 4m8-4v10l-8 4m0-10L4 7m8 10V7"
    />
  </svg>
);
const IconCurrency = () => (
  <svg
    className="w-5 h-5"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={1.8}
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
    />
  </svg>
);
const IconCheck = () => (
  <svg
    className="w-4 h-4"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2.5}
  >
    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
  </svg>
);
const IconAlert = () => (
  <svg
    className="w-4 h-4 shrink-0"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
    />
  </svg>
);
const IconInfo = () => (
  <svg
    className="w-4 h-4 shrink-0"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
    />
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
    <div
      className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl text-sm font-semibold
      ${type === "error" ? "bg-red-600 text-white" : "bg-emerald-600 text-white"}`}
    >
      {type === "error" ? <IconAlert /> : <IconCheck />}
      {msg}
      <button
        onClick={onClose}
        className="ml-1 opacity-70 hover:opacity-100 text-lg leading-none"
      >
        ×
      </button>
    </div>
  );
}

// ─── Spinner ──────────────────────────────────────────────────────────────────

function PageSpinner() {
  return (
    <div className="flex items-center justify-center min-h-96 gap-4">
      <div className="relative w-10 h-10">
        <div className="absolute inset-0 rounded-full border-2 border-amber-100" />
        <div className="absolute inset-0 rounded-full border-2 border-t-amber-500 animate-spin" />
      </div>
      <span className="text-gray-500 text-sm font-medium">
        Loading live prices…
      </span>
    </div>
  );
}

// ─── Live price card ──────────────────────────────────────────────────────────

function PriceCard({
  label,
  pkrTola,
  usdOz,
  subLabel,
  icon,
  colorClass,
  borderClass,
  bgClass,
}) {
  return (
    <div
      className={`rounded-2xl border ${borderClass} ${bgClass} p-5 flex flex-col gap-3 shadow-sm hover:shadow-md transition-shadow`}
    >
      <div className="flex items-center justify-between">
        <p className="text-xs font-bold uppercase tracking-widest text-gray-500">
          {label}
        </p>
        <div
          className={`w-8 h-8 rounded-xl flex items-center justify-center bg-white/60 ${colorClass}`}
        >
          {icon}
        </div>
      </div>
      <div>
        <p className="text-xs text-gray-500 font-medium mb-0.5">PKR per tola</p>
        <p className="text-2xl font-bold text-gray-900 leading-tight">
          {pkrTola != null ? `PKR ${fmt(pkrTola)}` : "—"}
        </p>
        <p className="text-xs text-gray-400 mt-0.5">1 tola = 11.664 g</p>
      </div>
      <div className="border-t border-white/70 pt-3">
        <p className="text-xs text-gray-500 font-medium mb-0.5">
          USD per troy oz
        </p>
        <p className="text-lg font-bold text-gray-700">
          {usdOz != null ? `$${fmt(usdOz, 2)}` : "—"}
        </p>
        <p className="text-xs text-gray-400 mt-0.5">1 troy oz = 31.103 g</p>
      </div>
      {subLabel && (
        <span className="self-start text-xs font-semibold text-gray-500 bg-white/70 px-2.5 py-1 rounded-lg">
          {subLabel}
        </span>
      )}
    </div>
  );
}

// ─── Diff input with live preview ────────────────────────────────────────────

function DiffField({
  label,
  value,
  onChange,
  livePrice,
  error,
  accentColor = "amber",
}) {
  const numVal = parseFloat(value) || 0;
  const preview = livePrice != null ? livePrice + numVal : null;
  const isNonZero = value !== "" && numVal !== 0;

  const borderActive =
    accentColor === "blue" ? "border-blue-400" : "border-amber-400";
  const focusBorder =
    accentColor === "blue"
      ? "focus-within:border-blue-400"
      : "focus-within:border-amber-400";
  const previewTextColor =
    accentColor === "blue" ? "text-blue-600" : "text-amber-600";

  return (
    <div className="flex flex-col gap-2 flex-1 min-w-60 max-w-xs">
      <label className="text-xs font-bold uppercase tracking-widest text-gray-500">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() =>
            onChange(sanitiseDiff(String((parseFloat(value) || 0) - 20)))
          }
          className="w-10 h-10 flex items-center justify-center rounded-xl border-2 border-gray-200 bg-white hover:bg-red-50 hover:border-red-300 text-gray-500 hover:text-red-600 font-bold text-sm transition shrink-0 select-none"
        >
          −20
        </button>

        <div
          className={`relative flex items-center rounded-xl border-2 bg-white transition-colors flex-1
    ${error ? "border-red-400" : isNonZero ? borderActive : `border-gray-200 ${focusBorder}`}`}
        >
          <span className="absolute left-3 text-xs font-bold text-gray-400 select-none pointer-events-none">
            PKR
          </span>
          <input
            type="text"
            inputMode="decimal"
            value={value}
            onChange={(e) => onChange(sanitiseDiff(e.target.value))}
            placeholder="0  (no difference)"
            className="w-full pl-12 pr-4 py-3 bg-transparent text-base font-bold text-gray-900 focus:outline-none rounded-xl placeholder-gray-300"
          />
          {isNonZero && (
            <span
              className={`absolute right-3 text-xs font-bold px-2 py-0.5 rounded-full shrink-0
        ${numVal > 0 ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-600"}`}
            >
              {numVal > 0 ? `+${fmt(numVal)}` : fmt(numVal)}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() =>
            onChange(sanitiseDiff(String((parseFloat(value) || 0) + 20)))
          }
          className="w-10 h-10 flex items-center justify-center rounded-xl border-2 border-gray-200 bg-white hover:bg-emerald-50 hover:border-emerald-300 text-gray-500 hover:text-emerald-600 font-bold text-sm transition shrink-0 select-none"
        >
          +20
        </button>
      </div>
      {error && (
        <p className="text-xs text-red-500 flex items-center gap-1">
          <IconAlert />
          {error}
        </p>
      )}
      <div className="bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 space-y-1.5 text-xs">
        <div className="flex justify-between text-gray-500">
          <span>Live market</span>
          <span className="font-semibold text-gray-700">
            {livePrice != null ? `PKR ${fmt(livePrice)}` : "—"}
          </span>
        </div>
        <div className="flex justify-between text-gray-500">
          <span>Difference</span>
          <span
            className={`font-semibold ${numVal > 0 ? "text-emerald-600" : numVal < 0 ? "text-red-500" : "text-gray-400"}`}
          >
            {value === "" || numVal === 0
              ? "PKR 0"
              : `${numVal > 0 ? "+" : ""}PKR ${fmt(numVal)}`}
          </span>
        </div>
        <div className="border-t border-gray-200 pt-1.5 flex justify-between">
          <span className="font-bold text-gray-700">Final price</span>
          <span
            className={`font-bold text-sm ${isNonZero ? previewTextColor : "text-gray-800"}`}
          >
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
        <div
          className={`w-9 h-9 rounded-xl ${iconBg} flex items-center justify-center shrink-0`}
        >
          {icon}
        </div>
        <div>
          <h2 className="text-base font-bold text-gray-900">{title}</h2>
          <p className="text-sm text-gray-500 mt-0.5">{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

// ─── Buy / Sell Tab Toggle ────────────────────────────────────────────────────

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
        <span className="ml-1.5 font-normal normal-case tracking-normal text-[10px] opacity-70">
          (customer buys)
        </span>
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
        <span className="ml-1.5 font-normal normal-case tracking-normal text-[10px] opacity-70">
          (customer sells)
        </span>
      </button>
    </div>
  );
}

// ─── Currency Row (shared between sell & buy tabs) ────────────────────────────
// Extracted so both tabs use identical preview logic — eliminates the divergence
// that caused buy-rate preview to not update.

function CurrencyTableRow({
  code,
  meta,
  liveRate,
  goldPKR_24k,
  inputVal,
  accentColor,
  error,
  saving,
  onInputChange,
  onSave,
  rateLabel,
}) {
  const numInput = parseFloat(inputVal) || 0;
  // ── FIX: previewRate is always computed from the live input value ──────────
  // Previously the buy tab had a copy-paste where liveRate could be stale.
  // Now both tabs share this component so the derivation is identical.
  const previewRate = liveRate != null ? liveRate + numInput : null;
  const goldInCurr =
    goldPKR_24k != null && previewRate ? goldPKR_24k / previewRate : null;

  const isNonZero = numInput !== 0;
  const borderActive =
    accentColor === "blue" ? "border-blue-400" : "border-amber-400";
  const focusBorder =
    accentColor === "blue"
      ? "focus-within:border-blue-400"
      : "focus-within:border-amber-400";
  const rateTextColor =
    accentColor === "blue" ? "text-blue-600" : "text-amber-600";
  const btnClass =
    accentColor === "blue"
      ? "bg-blue-600 hover:bg-blue-700"
      : "bg-gray-900 hover:bg-gray-700";

  return (
    <tr className="hover:bg-gray-50/70 transition-colors">
      {/* Currency name */}
      <td className="px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="text-2xl leading-none">{meta.flag}</span>
          <div>
            <p className="font-bold text-gray-900">{code}</p>
            <p className="text-xs text-gray-400">{meta.name}</p>
          </div>
        </div>
      </td>

      {/* Live rate */}
      <td className="px-5 py-4">
        <p className="font-mono font-semibold text-gray-800">
          {liveRate != null ? `PKR ${fmt(liveRate, 2)}` : "—"}
        </p>
        <p className="text-xs text-gray-400">1 {code} = PKR</p>
      </td>

      {/* Difference input */}
      <td className="px-5 py-4">
        <div className="flex flex-col gap-1">
          <div
            className={`relative flex items-center rounded-xl border-2 bg-white transition-colors w-40
            ${error ? "border-red-400" : isNonZero ? borderActive : `border-gray-200 ${focusBorder}`}`}
          >
            <span className="absolute left-3 text-xs text-gray-400 font-semibold select-none pointer-events-none">
              PKR
            </span>
            <input
              type="text"
              inputMode="decimal"
              placeholder="0"
              value={inputVal}
              onChange={(e) => onInputChange(sanitiseDiff(e.target.value))}
              className="w-full pl-11 pr-3 py-2.5 bg-transparent text-sm font-bold text-gray-900 focus:outline-none rounded-xl placeholder-gray-300"
            />
          </div>
          {error && (
            <p className="text-xs text-red-500 flex items-center gap-1">
              <IconAlert />
              {error}
            </p>
          )}
        </div>
      </td>

      {/* ── FIX: "Your Rate" column now always shows previewRate (live input) ── */}
      <td className="px-5 py-4">
        <p
          className={`font-mono font-bold ${isNonZero ? rateTextColor : "text-gray-700"}`}
        >
          {previewRate != null ? `PKR ${fmt(previewRate, 2)}` : "—"}
        </p>
        {isNonZero && (
          <p
            className={`text-xs font-semibold mt-0.5 ${numInput > 0 ? "text-emerald-600" : "text-red-500"}`}
          >
            {numInput > 0 ? "+" : ""}PKR {fmt(numInput, 2)}
          </p>
        )}
      </td>

      {/* Gold per tola at this rate */}
      <td className="px-5 py-4">
        <p className="font-semibold text-gray-800">
          {goldInCurr != null ? `${meta.symbol}${fmt(goldInCurr, 2)}` : "—"}
        </p>
        <p className="text-xs text-gray-400">at {rateLabel} rate</p>
      </td>

      {/* Action */}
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

// Mobile variant of the same row
function CurrencyMobileRow({
  code,
  meta,
  liveRate,
  goldPKR_24k,
  inputVal,
  accentColor,
  saving,
  onInputChange,
  onSave,
  rateLabel,
}) {
  const numInput = parseFloat(inputVal) || 0;
  const previewRate = liveRate != null ? liveRate + numInput : null;
  const goldInCurr =
    goldPKR_24k != null && previewRate ? goldPKR_24k / previewRate : null;

  const isNonZero = numInput !== 0;
  const borderActive =
    accentColor === "blue" ? "border-blue-400" : "border-amber-400";
  const focusBorder =
    accentColor === "blue"
      ? "focus-within:border-blue-400"
      : "focus-within:border-amber-400";
  const rateColor = accentColor === "blue" ? "text-blue-600" : "text-amber-600";
  const btnClass =
    accentColor === "blue"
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
          <p className="font-mono font-bold text-gray-800">
            {liveRate != null ? `PKR ${fmt(liveRate, 2)}` : "—"}
          </p>
          <p className="text-xs text-gray-400">live rate</p>
        </div>
      </div>
      <div className="flex gap-3 items-end">
        <div className="flex-1">
          <label className="text-xs font-bold text-gray-400 uppercase tracking-widest block mb-1">
            {rateLabel === "sell" ? "Sell" : "Buy"} Difference
          </label>
          <div
            className={`relative flex items-center rounded-xl border-2 bg-white transition-colors
            ${isNonZero ? borderActive : `border-gray-200 ${focusBorder}`}`}
          >
            <span className="absolute left-3 text-xs text-gray-400 font-semibold select-none pointer-events-none">
              PKR
            </span>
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
          <span
            className={`font-bold ${isNonZero ? rateColor : "text-gray-500"}`}
          >
            {rateLabel === "sell" ? "Sell" : "Buy"} rate: PKR{" "}
            {fmt(previewRate, 2)}
            {isNonZero && ` (${numInput > 0 ? "+" : ""}${fmt(numInput, 2)})`}
          </span>
          {goldInCurr != null && (
            <span className="text-gray-500">
              Gold: {meta.symbol}
              {fmt(goldInCurr, 2)}/tola
            </span>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function PriceManagement() {
  const [prices, setPrices] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pageError, setPageError] = useState("");

  // ── Gold sell form ─────────────────────────────────────────────────────────
  const [goldSellForm, setGoldSellForm] = useState({
    diff_24k: "",
    diff_2385k: "",
  });
  const [goldSellErrors, setGoldSellErrors] = useState({});
  const [goldSellSaving, setGoldSellSaving] = useState(false);

  // ── Gold buy form ──────────────────────────────────────────────────────────
  const [goldBuyForm, setGoldBuyForm] = useState({
    buy_diff_24k: "",
    buy_diff_2385k: "",
  });
  const [goldBuyErrors, setGoldBuyErrors] = useState({});
  const [goldBuySaving, setGoldBuySaving] = useState(false);

  // ── Gold tab ───────────────────────────────────────────────────────────────
  const [goldTab, setGoldTab] = useState("sell");

  // ── Silver sell form ───────────────────────────────────────────────────────
  const [silverSellInput, setSilverSellInput] = useState("");
  const [silverSellError, setSilverSellError] = useState("");
  const [silverSellSaving, setSilverSellSaving] = useState(false);

  // ── Silver buy form ────────────────────────────────────────────────────────
  const [silverBuyInput, setSilverBuyInput] = useState("");
  const [silverBuyError, setSilverBuyError] = useState("");
  const [silverBuySaving, setSilverBuySaving] = useState(false);

  // ── Silver tab ─────────────────────────────────────────────────────────────
  const [silverTab, setSilverTab] = useState("sell");

  // ── Currency sell form ─────────────────────────────────────────────────────
  const [currencySellForm, setCurrencySellForm] = useState({});
  const [currencySellErrors, setCurrencySellErrors] = useState({});
  const [currencySellSaving, setCurrencySellSaving] = useState({});
  const [currencySellUpdateAllSaving, setCurrencySellUpdateAllSaving] =
    useState(false);
  const [currencySellResetAllSaving, setCurrencySellResetAllSaving] =
    useState(false);

  // ── Currency buy form ──────────────────────────────────────────────────────
  const [currencyBuyForm, setCurrencyBuyForm] = useState({});
  const [currencyBuyErrors, setCurrencyBuyErrors] = useState({});
  const [currencyBuySaving, setCurrencyBuySaving] = useState({});
  const [currencyBuyUpdateAllSaving, setCurrencyBuyUpdateAllSaving] =
    useState(false);
  const [currencyBuyResetAllSaving, setCurrencyBuyResetAllSaving] =
    useState(false);

  // ── Currency tab ───────────────────────────────────────────────────────────
  const [currencyTab, setCurrencyTab] = useState("sell");

  const [toast, setToast] = useState({ msg: "", type: "success" });
  const {
    prices: ssePrices,
    connected: sseConnected,
    lastUpdated: sseLastUpdated,
    error: sseError,
  } = useLivePrices();

  const showToast = (msg, type = "success") => setToast({ msg, type });

  // ── Fetch ──────────────────────────────────────────────────────────────────
  const fetchPrices = useCallback(async (isRefresh = false) => {
    setPageError("");
    isRefresh ? setRefreshing(true) : setLoading(true);
    try {
      const res = await saAPI.getAllPrices();
      const { adjusted } = res.data;
      setPrices(res.data);

      // Seed gold sell form
      const d24 = adjusted?.gold?.diff_24k;
      const d2385 = adjusted?.gold?.diff_2385k;
      setGoldSellForm({
        diff_24k: d24 != null && d24 !== 0 ? d24.toString() : "",
        diff_2385k: d2385 != null && d2385 !== 0 ? d2385.toString() : "",
      });

      // Seed gold buy form
      const bd24 = adjusted?.gold?.buy_diff_24k;
      const bd2385 = adjusted?.gold?.buy_diff_2385k;
      setGoldBuyForm({
        buy_diff_24k: bd24 != null && bd24 !== 0 ? bd24.toString() : "",
        buy_diff_2385k: bd2385 != null && bd2385 !== 0 ? bd2385.toString() : "",
      });

      // Seed silver sell form
      const sDiff = adjusted?.silver?.diff_silver;
      setSilverSellInput(sDiff != null && sDiff !== 0 ? sDiff.toString() : "");

      // Seed silver buy form
      const sbDiff = adjusted?.silver?.buy_diff_silver;
      setSilverBuyInput(
        sbDiff != null && sbDiff !== 0 ? sbDiff.toString() : "",
      );

      // ── FIX: seed BOTH sell and buy currency forms from the API response ──
      // Previously buy form was seeded but the key read from the API was
      // `adjusted?.currencies?.[code]?.buy_difference` — this is correct only
      // if the backend Currency document has a `buy_difference` field.
      // We now also fall back to 0 explicitly and convert to string so the
      // input is never undefined (which React treats as uncontrolled).
      const initSell = {};
      const initBuy = {};
      Object.keys(CURRENCY_META).forEach((code) => {
        const sellDiff = adjusted?.currencies?.[code]?.difference ?? 0;
        const buyDiff = adjusted?.currencies?.[code]?.buy_difference ?? 0;
        // Show the saved non-zero difference in the input; show "" for 0 so
        // the placeholder is visible (matches sell-tab behaviour).
        initSell[code] = sellDiff !== 0 ? String(sellDiff) : "";
        initBuy[code] = buyDiff !== 0 ? String(buyDiff) : "";
      });
      setCurrencySellForm(initSell);
      setCurrencyBuyForm(initBuy);
    } catch (err) {
      setPageError(
        err.response?.data?.message ||
          "Failed to load prices. Is the backend running?",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchPrices();
  }, [fetchPrices]);

  // ── Save gold SELL prices ──────────────────────────────────────────────────
  const handleGoldSellUpdate = async (e) => {
    e.preventDefault();
    const errs = {};
    if (goldSellForm.diff_24k !== "" && isNaN(Number(goldSellForm.diff_24k)))
      errs.diff_24k = "Enter a valid number";
    if (
      goldSellForm.diff_2385k !== "" &&
      isNaN(Number(goldSellForm.diff_2385k))
    )
      errs.diff_2385k = "Enter a valid number";
    setGoldSellErrors(errs);
    if (Object.keys(errs).length) return;

    setGoldSellSaving(true);
    try {
      await saAPI.updatePriceDifference({
        diff_24k: Number(goldSellForm.diff_24k || 0),
        diff_2385k: Number(goldSellForm.diff_2385k || 0),
      });
      showToast("Gold sell prices saved. All shop admins notified.");
      fetchPrices(true);
    } catch (err) {
      showToast(
        err.response?.data?.message || "Failed to save gold sell prices.",
        "error",
      );
    } finally {
      setGoldSellSaving(false);
    }
  };

  // ── Save gold BUY prices ───────────────────────────────────────────────────
  const handleGoldBuyUpdate = async (e) => {
    e.preventDefault();
    const errs = {};
    if (
      goldBuyForm.buy_diff_24k !== "" &&
      isNaN(Number(goldBuyForm.buy_diff_24k))
    )
      errs.buy_diff_24k = "Enter a valid number";
    if (
      goldBuyForm.buy_diff_2385k !== "" &&
      isNaN(Number(goldBuyForm.buy_diff_2385k))
    )
      errs.buy_diff_2385k = "Enter a valid number";
    setGoldBuyErrors(errs);
    if (Object.keys(errs).length) return;

    setGoldBuySaving(true);
    try {
      await saAPI.updatePriceDifference({
        buy_diff_24k: Number(goldBuyForm.buy_diff_24k || 0),
        buy_diff_2385k: Number(goldBuyForm.buy_diff_2385k || 0),
      });
      showToast("Gold buy prices saved. All shop admins notified.");
      fetchPrices(true);
    } catch (err) {
      showToast(
        err.response?.data?.message || "Failed to save gold buy prices.",
        "error",
      );
    } finally {
      setGoldBuySaving(false);
    }
  };

  // ── Save silver SELL price ─────────────────────────────────────────────────
  const handleSilverSellUpdate = async (e) => {
    e.preventDefault();
    if (silverSellInput !== "" && isNaN(Number(silverSellInput))) {
      setSilverSellError("Enter a valid number");
      return;
    }
    setSilverSellError("");
    setSilverSellSaving(true);
    try {
      await saAPI.updateSilverPriceDifference({
        diff_silver: Number(silverSellInput || 0),
      });
      showToast("Silver sell price saved. All shop admins notified.");
      fetchPrices(true);
    } catch (err) {
      showToast(
        err.response?.data?.message || "Failed to save silver sell price.",
        "error",
      );
    } finally {
      setSilverSellSaving(false);
    }
  };

  // ── Save silver BUY price ──────────────────────────────────────────────────
  const handleSilverBuyUpdate = async (e) => {
    e.preventDefault();
    if (silverBuyInput !== "" && isNaN(Number(silverBuyInput))) {
      setSilverBuyError("Enter a valid number");
      return;
    }
    setSilverBuyError("");
    setSilverBuySaving(true);
    try {
      await saAPI.updateSilverPriceDifference({
        buy_diff_silver: Number(silverBuyInput || 0),
      });
      showToast("Silver buy price saved. All shop admins notified.");
      fetchPrices(true);
    } catch (err) {
      showToast(
        err.response?.data?.message || "Failed to save silver buy price.",
        "error",
      );
    } finally {
      setSilverBuySaving(false);
    }
  };

  // ── Save currency SELL rate ────────────────────────────────────────────────
  const handleCurrencySellUpdate = async (code) => {
    const raw = currencySellForm[code] ?? "";
    if (raw !== "" && isNaN(Number(raw))) {
      setCurrencySellErrors((e) => ({ ...e, [code]: "Enter a valid number" }));
      return;
    }
    setCurrencySellErrors((e) => ({ ...e, [code]: "" }));
    setCurrencySellSaving((s) => ({ ...s, [code]: true }));
    try {
      await saAPI.updateCurrency(code, { difference: Number(raw || 0) });
      showToast(`${code} sell rate updated.`);
      fetchPrices(true);
    } catch (err) {
      showToast(
        err.response?.data?.message || `Failed to update ${code}.`,
        "error",
      );
    } finally {
      setCurrencySellSaving((s) => ({ ...s, [code]: false }));
    }
  };

  // Update All Currency Sell Rates
  const handleCurrencySellUpdateAll = async () => {
    setCurrencySellUpdateAllSaving(true);
    let hasError = false;

    try {
      // Validate all inputs first
      const errors = {};
      const updates = [];

      Object.keys(CURRENCY_META).forEach((code) => {
        const raw = currencySellForm[code] ?? "";
        if (raw !== "" && isNaN(Number(raw))) {
          errors[code] = "Enter a valid number";
          hasError = true;
        } else {
          updates.push({ code, difference: Number(raw || 0) });
        }
      });

      if (hasError) {
        setCurrencySellErrors(errors);
        showToast("Please fix invalid values before updating all.", "error");
        setCurrencySellUpdateAllSaving(false);
        return;
      }

      // Clear all errors
      setCurrencySellErrors({});

      // Update all currencies ONE BY ONE to avoid rate limiting
      const results = [];
      for (const { code, difference } of updates) {
        try {
          await saAPI.updateCurrency(code, { difference });
          results.push({ code, success: true });
        } catch (err) {
          results.push({ code, success: false, error: err.message });
          console.error(`Failed to update ${code}:`, err);
        }
      }

      const failures = results.filter((r) => !r.success);
      if (failures.length > 0) {
        showToast(
          `Updated ${results.length - failures.length}/${updates.length} currencies. ${failures.length} failed.`,
          "error",
        );
      } else {
        showToast("All currency sell rates updated successfully.");
      }

      await fetchPrices(true);
    } catch (err) {
      showToast(
        err.response?.data?.message || "Failed to update all sell rates.",
        "error",
      );
    } finally {
      setCurrencySellUpdateAllSaving(false);
    }
  };

  // Reset All Currency Sell Rates to 0
  const handleCurrencySellResetAll = async () => {
    setCurrencySellResetAllSaving(true);

    try {
      // Reset all form inputs to empty strings (shows placeholder)
      const resetForm = {};
      Object.keys(CURRENCY_META).forEach((code) => {
        resetForm[code] = "";
      });
      setCurrencySellForm(resetForm);
      setCurrencySellErrors({});

      // Update all currencies to difference 0 ONE BY ONE
      const results = [];
      for (const code of Object.keys(CURRENCY_META)) {
        try {
          await saAPI.updateCurrency(code, { difference: 0 });
          results.push({ code, success: true });
        } catch (err) {
          results.push({ code, success: false, error: err.message });
          console.error(`Failed to reset ${code}:`, err);
        }
      }

      const failures = results.filter((r) => !r.success);
      if (failures.length > 0) {
        showToast(
          `Reset ${results.length - failures.length}/${results.length} currencies. ${failures.length} failed.`,
          "error",
        );
      } else {
        showToast("All currency sell rates reset to 0.");
      }

      await fetchPrices(true);
    } catch (err) {
      showToast(
        err.response?.data?.message || "Failed to reset all sell rates.",
        "error",
      );
    } finally {
      setCurrencySellResetAllSaving(false);
    }
  };

  // ── Save currency BUY rate ─────────────────────────────────────────────────
  const handleCurrencyBuyUpdate = async (code) => {
    const raw = currencyBuyForm[code] ?? "";
    if (raw !== "" && isNaN(Number(raw))) {
      setCurrencyBuyErrors((e) => ({ ...e, [code]: "Enter a valid number" }));
      return;
    }
    setCurrencyBuyErrors((e) => ({ ...e, [code]: "" }));
    setCurrencyBuySaving((s) => ({ ...s, [code]: true }));
    try {
      await saAPI.updateCurrency(code, { buy_difference: Number(raw || 0) });
      showToast(`${code} buy rate updated.`);
      fetchPrices(true);
    } catch (err) {
      showToast(
        err.response?.data?.message || `Failed to update ${code} buy rate.`,
        "error",
      );
    } finally {
      setCurrencyBuySaving((s) => ({ ...s, [code]: false }));
    }
  };

  // Update All Currency Buy Rates
  const handleCurrencyBuyUpdateAll = async () => {
    setCurrencyBuyUpdateAllSaving(true);
    let hasError = false;

    try {
      // Validate all inputs first
      const errors = {};
      const updates = [];

      Object.keys(CURRENCY_META).forEach((code) => {
        const raw = currencyBuyForm[code] ?? "";
        if (raw !== "" && isNaN(Number(raw))) {
          errors[code] = "Enter a valid number";
          hasError = true;
        } else {
          updates.push({ code, buy_difference: Number(raw || 0) });
        }
      });

      if (hasError) {
        setCurrencyBuyErrors(errors);
        showToast("Please fix invalid values before updating all.", "error");
        setCurrencyBuyUpdateAllSaving(false);
        return;
      }

      // Clear all errors
      setCurrencyBuyErrors({});

      // Update all currencies ONE BY ONE to avoid rate limiting
      const results = [];
      for (const { code, buy_difference } of updates) {
        try {
          await saAPI.updateCurrency(code, { buy_difference });
          results.push({ code, success: true });
        } catch (err) {
          results.push({ code, success: false, error: err.message });
          console.error(`Failed to update ${code} buy rate:`, err);
        }
      }

      const failures = results.filter((r) => !r.success);
      if (failures.length > 0) {
        showToast(
          `Updated ${results.length - failures.length}/${updates.length} currencies. ${failures.length} failed.`,
          "error",
        );
      } else {
        showToast("All currency buy rates updated successfully.");
      }

      await fetchPrices(true);
    } catch (err) {
      showToast(
        err.response?.data?.message || "Failed to update all buy rates.",
        "error",
      );
    } finally {
      setCurrencyBuyUpdateAllSaving(false);
    }
  };

  // Reset All Currency Buy Rates to 0

  const handleCurrencyBuyResetAll = async () => {
    setCurrencyBuyResetAllSaving(true);

    try {
      // Reset all form inputs to empty strings (shows placeholder)
      const resetForm = {};
      Object.keys(CURRENCY_META).forEach((code) => {
        resetForm[code] = "";
      });
      setCurrencyBuyForm(resetForm);
      setCurrencyBuyErrors({});

      // Update all currencies to buy_difference 0 ONE BY ONE
      const results = [];
      for (const code of Object.keys(CURRENCY_META)) {
        try {
          await saAPI.updateCurrency(code, { buy_difference: 0 });
          results.push({ code, success: true });
        } catch (err) {
          results.push({ code, success: false, error: err.message });
          console.error(`Failed to reset ${code} buy rate:`, err);
        }
      }

      const failures = results.filter((r) => !r.success);
      if (failures.length > 0) {
        showToast(
          `Reset ${results.length - failures.length}/${results.length} currencies. ${failures.length} failed.`,
          "error",
        );
      } else {
        showToast("All currency buy rates reset to 0.");
      }

      await fetchPrices(true);
    } catch (err) {
      showToast(
        err.response?.data?.message || "Failed to reset all buy rates.",
        "error",
      );
    } finally {
      setCurrencyBuyResetAllSaving(false);
    }
  };

  // ── Derived display values ─────────────────────────────────────────────────
  // Use SSE live prices when connected, else REST snapshot
  const live = sseConnected && ssePrices ? ssePrices : prices?.live;
  const adjusted = prices?.adjusted;

  const goldUSD_oz = live?.gold?.priceUSD;
  const goldPKR_24k =
    live?.gold?.basePricePerTolaPKR ?? live?.gold?.pricePerTolaPKR;
  const goldPKR_2385k =
    live?.gold?.base2385PerTolaPKR ??
    live?.gold?.price2385PerTolaPKR ??
    (goldPKR_24k != null ? Math.round(goldPKR_24k * (23.85 / 24)) : null);
  const gold2385_usd_oz = goldUSD_oz != null ? goldUSD_oz * (23.85 / 24) : null;

  const silverUSD_oz = live?.silver?.priceUSD;
  const silverPKR =
    live?.silver?.basePricePerTolaPKR ?? live?.silver?.pricePerTolaPKR;

  // Sell diffs
  const adj_diff_24k = adjusted?.gold?.diff_24k ?? 0;
  const adj_diff_2385k = adjusted?.gold?.diff_2385k ?? 0;
  const adj_diff_silver = adjusted?.silver?.diff_silver ?? 0;

  // Buy diffs
  const adj_buy_diff_24k = adjusted?.gold?.buy_diff_24k ?? 0;
  const adj_buy_diff_2385k = adjusted?.gold?.buy_diff_2385k ?? 0;
  const adj_buy_diff_silver = adjusted?.silver?.buy_diff_silver ?? 0;

  // Sell prices
  const adjSellPrice_24k =
    goldPKR_24k != null ? goldPKR_24k + adj_diff_24k : null;
  const adjSellPrice_2385k =
    goldPKR_2385k != null ? goldPKR_2385k + adj_diff_2385k : null;
  const adjSellPrice_silver =
    silverPKR != null ? silverPKR + adj_diff_silver : null;

  // Buy prices
  const adjBuyPrice_24k =
    goldPKR_24k != null ? goldPKR_24k + adj_buy_diff_24k : null;
  const adjBuyPrice_2385k =
    goldPKR_2385k != null ? goldPKR_2385k + adj_buy_diff_2385k : null;
  const adjBuyPrice_silver =
    silverPKR != null ? silverPKR + adj_buy_diff_silver : null;

  // Helper to get the raw live currency rates regardless of SSE or REST structure
  const getRawCurrencies = (liveData) => {
    if (!liveData?.currencies) return {};
    // SSE sends { live: { USD: {...} }, adjusted: {...} }
    if (liveData.currencies.live) return liveData.currencies.live;
    // REST snapshot sends the flat currencies object directly
    return liveData.currencies;
  };

  // Currency rows — live rates only; differences come from form state
  const rawCurrencies = getRawCurrencies(live);
  const currencyRows = Object.entries(CURRENCY_META).map(([code, meta]) => ({
    code,
    meta,
    liveRate: rawCurrencies[code]?.rate ?? null,
  }));

  const lastUpdated = (() => {
    if (sseConnected && sseLastUpdated) {
      return sseLastUpdated.toLocaleString("en-PK", {
        dateStyle: "medium",
        timeStyle: "short",
      });
    }
    if (live?.timestamp) {
      return new Date(live.timestamp).toLocaleString("en-PK", {
        dateStyle: "medium",
        timeStyle: "short",
      });
    }
    return null;
  })();

  // ── Render guards ──────────────────────────────────────────────────────────
  if (loading) return <PageSpinner />;

  if (pageError)
    return (
      <div className="flex flex-col items-center justify-center min-h-96 gap-4 text-center">
        <div className="w-14 h-14 rounded-2xl bg-red-50 flex items-center justify-center text-red-400">
          <IconAlert />
        </div>
        <div>
          <p className="font-bold text-gray-800 text-lg">
            Could not load prices
          </p>
          <p className="text-sm text-gray-500 mt-1 max-w-sm">{pageError}</p>
        </div>
        <button
          onClick={() => fetchPrices()}
          className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-sm font-bold rounded-xl transition"
        >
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
          <p className="text-sm text-gray-500 mt-0.5">
            Live rates · Set sell & buy markups · Currency adjustments
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* ✅ LIVE BADGE */}
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold
            ${sseConnected ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-600"}`}
          >
            <span
              className={`w-2 h-2 rounded-full ${sseConnected ? "bg-emerald-400 animate-pulse" : "bg-red-400"}`}
            />
            {sseConnected ? "Live" : "Offline"}
          </span>

          {lastUpdated && (
            <p className="text-xs text-gray-400 hidden sm:block">
              Last update:{" "}
              <span className="font-semibold text-gray-600">{lastUpdated}</span>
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
        <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">
          Live Market Prices
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          <PriceCard
            label="Gold 24 Karat"
            pkrTola={goldPKR_24k}
            usdOz={goldUSD_oz}
            subLabel="Pure 24K"
            icon={<IconGold />}
            colorClass="text-yellow-600"
            borderClass="border-yellow-200"
            bgClass="bg-gradient-to-br from-yellow-50 to-amber-50"
          />
          <PriceCard
            label="Gold 23.85 Karat"
            pkrTola={goldPKR_2385k}
            usdOz={gold2385_usd_oz}
            subLabel="Hallmark 23.85K"
            icon={<IconGold />}
            colorClass="text-amber-600"
            borderClass="border-amber-200"
            bgClass="bg-gradient-to-br from-amber-50 to-orange-50"
          />
          <PriceCard
            label="Silver 999"
            pkrTola={silverPKR}
            usdOz={silverUSD_oz}
            subLabel="Fine Silver"
            icon={<IconSilver />}
            colorClass="text-slate-500"
            borderClass="border-slate-200"
            bgClass="bg-gradient-to-br from-slate-50 to-gray-100"
          />
        </div>
      </section>

      {/* ── 3. Current saved shop prices (SELL + BUY) ── */}
      {(adjSellPrice_24k != null || adjBuyPrice_24k != null) && (
        <section>
          <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">
            Your Current Shop Prices (Saved)
          </p>

          <p className="text-xs font-semibold text-amber-600 uppercase tracking-widest mb-2 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />
            Sell Prices — Customer Buys
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
            {[
              {
                label: "24K — Sell Price",
                price: adjSellPrice_24k,
                diff: adj_diff_24k,
                live: goldPKR_24k,
                grad: "from-yellow-50 to-amber-100",
                border: "border-yellow-200",
                text: "text-yellow-700",
              },
              {
                label: "23.85K — Sell Price",
                price: adjSellPrice_2385k,
                diff: adj_diff_2385k,
                live: goldPKR_2385k,
                grad: "from-amber-50 to-orange-100",
                border: "border-amber-200",
                text: "text-amber-700",
              },
              {
                label: "Silver 999 — Sell Price",
                price: adjSellPrice_silver,
                diff: adj_diff_silver,
                live: silverPKR,
                grad: "from-slate-50 to-gray-100",
                border: "border-slate-200",
                text: "text-slate-700",
              },
            ].map(({ label, price, diff, live: lv, grad, border, text }) => (
              <div
                key={label}
                className={`bg-linear-to-br ${grad} border ${border} rounded-2xl p-5`}
              >
                <p
                  className={`text-xs font-bold uppercase tracking-widest ${text} mb-2`}
                >
                  {label}
                </p>
                <p className="text-3xl font-bold text-gray-900">
                  {price != null ? `PKR ${fmt(price)}` : "—"}
                </p>
                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                  <span className="text-gray-600">
                    Live: <span className="font-semibold">PKR {fmt(lv)}</span>
                  </span>
                  <span
                    className={`font-semibold ${diff > 0 ? "text-emerald-700" : diff < 0 ? "text-red-600" : "text-gray-500"}`}
                  >
                    {diff === 0
                      ? "No markup"
                      : `Markup: ${diff > 0 ? "+" : ""}PKR ${fmt(diff)}`}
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
              {
                label: "24K — Buy Price",
                price: adjBuyPrice_24k,
                diff: adj_buy_diff_24k,
                live: goldPKR_24k,
                grad: "from-blue-50 to-sky-100",
                border: "border-blue-200",
                text: "text-blue-700",
              },
              {
                label: "23.85K — Buy Price",
                price: adjBuyPrice_2385k,
                diff: adj_buy_diff_2385k,
                live: goldPKR_2385k,
                grad: "from-sky-50 to-blue-100",
                border: "border-sky-200",
                text: "text-sky-700",
              },
              {
                label: "Silver 999 — Buy Price",
                price: adjBuyPrice_silver,
                diff: adj_buy_diff_silver,
                live: silverPKR,
                grad: "from-cyan-50 to-blue-50",
                border: "border-cyan-200",
                text: "text-cyan-700",
              },
            ].map(({ label, price, diff, live: lv, grad, border, text }) => (
              <div
                key={label}
                className={`bg-linear-to-br ${grad} border ${border} rounded-2xl p-5`}
              >
                <p
                  className={`text-xs font-bold uppercase tracking-widest ${text} mb-2`}
                >
                  {label}
                </p>
                <p className="text-3xl font-bold text-gray-900">
                  {price != null ? `PKR ${fmt(price)}` : "—"}
                </p>
                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                  <span className="text-gray-600">
                    Live: <span className="font-semibold">PKR {fmt(lv)}</span>
                  </span>
                  <span
                    className={`font-semibold ${diff < 0 ? "text-red-600" : diff > 0 ? "text-emerald-700" : "text-gray-500"}`}
                  >
                    {diff === 0
                      ? "No difference"
                      : `Diff: ${diff > 0 ? "+" : ""}PKR ${fmt(diff)}`}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── 4. Set gold markup — SELL + BUY tabs ── */}
      <SectionCard
        icon={
          <span className="text-yellow-600">
            <IconGold />
          </span>
        }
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
              Sell price = what the customer pays when buying gold from you.
              Saving notifies all active shop admins.
            </div>
            <form onSubmit={handleGoldSellUpdate}>
              <div className="flex flex-wrap gap-6">
                <DiffField
                  label="24K Sell Difference (PKR / tola)"
                  value={goldSellForm.diff_24k}
                  onChange={(v) =>
                    setGoldSellForm((f) => ({ ...f, diff_24k: v }))
                  }
                  livePrice={goldPKR_24k}
                  error={goldSellErrors.diff_24k}
                  accentColor="amber"
                />
                <DiffField
                  label="23.85K Sell Difference (PKR / tola)"
                  value={goldSellForm.diff_2385k}
                  onChange={(v) =>
                    setGoldSellForm((f) => ({ ...f, diff_2385k: v }))
                  }
                  livePrice={goldPKR_2385k}
                  error={goldSellErrors.diff_2385k}
                  accentColor="amber"
                />
              </div>
              <div className="mt-6 flex items-center gap-3 flex-wrap">
                <button
                  type="submit"
                  disabled={goldSellSaving}
                  className="px-7 py-3 bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white font-bold text-sm rounded-xl shadow-sm transition"
                >
                  {goldSellSaving ? "Saving…" : "Save Gold Sell Prices"}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    setGoldSellForm({ diff_24k: "", diff_2385k: "" });
                    setGoldSellErrors({});
                    // Save zeros to backend
                    setGoldSellSaving(true);
                    try {
                      await saAPI.updatePriceDifference({
                        diff_24k: 0,
                        diff_2385k: 0,
                      });
                      showToast(
                        "Gold sell prices reset to 0. All shop admins notified.",
                      );
                      fetchPrices(true);
                    } catch (err) {
                      showToast(
                        err.response?.data?.message ||
                          "Failed to reset gold sell prices.",
                        "error",
                      );
                    } finally {
                      setGoldSellSaving(false);
                    }
                  }}
                  className="px-5 py-3 border border-gray-200 hover:bg-gray-50 text-gray-600 font-semibold text-sm rounded-xl transition"
                >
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
              Buy price = what your shop pays when a customer sells gold to you.
              Usually a negative difference (below market). Saving notifies all
              active shop admins.
            </div>
            <form onSubmit={handleGoldBuyUpdate}>
              <div className="flex flex-wrap gap-6">
                <DiffField
                  label="24K Buy Difference (PKR / tola)"
                  value={goldBuyForm.buy_diff_24k}
                  onChange={(v) =>
                    setGoldBuyForm((f) => ({ ...f, buy_diff_24k: v }))
                  }
                  livePrice={goldPKR_24k}
                  error={goldBuyErrors.buy_diff_24k}
                  accentColor="blue"
                />
                <DiffField
                  label="23.85K Buy Difference (PKR / tola)"
                  value={goldBuyForm.buy_diff_2385k}
                  onChange={(v) =>
                    setGoldBuyForm((f) => ({ ...f, buy_diff_2385k: v }))
                  }
                  livePrice={goldPKR_2385k}
                  error={goldBuyErrors.buy_diff_2385k}
                  accentColor="blue"
                />
              </div>
              <div className="mt-6 flex items-center gap-3 flex-wrap">
                <button
                  type="submit"
                  disabled={goldBuySaving}
                  className="px-7 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold text-sm rounded-xl shadow-sm transition"
                >
                  {goldBuySaving ? "Saving…" : "Save Gold Buy Prices"}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    setGoldBuyForm({ buy_diff_24k: "", buy_diff_2385k: "" });
                    setGoldBuyErrors({});
                    setGoldBuySaving(true);
                    try {
                      await saAPI.updatePriceDifference({
                        buy_diff_24k: 0,
                        buy_diff_2385k: 0,
                      });
                      showToast(
                        "Gold buy prices reset to 0. All shop admins notified.",
                      );
                      fetchPrices(true);
                    } catch (err) {
                      showToast(
                        err.response?.data?.message ||
                          "Failed to reset gold buy prices.",
                        "error",
                      );
                    } finally {
                      setGoldBuySaving(false);
                    }
                  }}
                  className="px-5 py-3 border border-gray-200 hover:bg-gray-50 text-gray-600 font-semibold text-sm rounded-xl transition"
                >
                  Reset to 0
                </button>
              </div>
            </form>
          </>
        )}
      </SectionCard>

      {/* ── 5. Set silver markup — SELL + BUY tabs ── */}
      <SectionCard
        icon={
          <span className="text-slate-500">
            <IconSilver />
          </span>
        }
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
              Sell price = what the customer pays when buying silver from you.
              Saving notifies all active shop admins.
            </div>
            <form onSubmit={handleSilverSellUpdate}>
              <div className="flex flex-wrap gap-6">
                <DiffField
                  label="Silver Sell Difference (PKR / tola)"
                  value={silverSellInput}
                  onChange={(v) => {
                    setSilverSellInput(v);
                    if (silverSellError) setSilverSellError("");
                  }}
                  livePrice={silverPKR}
                  error={silverSellError}
                  accentColor="amber"
                />
              </div>
              <div className="mt-6 flex items-center gap-3 flex-wrap">
                <button
                  type="submit"
                  disabled={silverSellSaving}
                  className="px-7 py-3 bg-slate-700 hover:bg-slate-800 disabled:opacity-60 text-white font-bold text-sm rounded-xl shadow-sm transition"
                >
                  {silverSellSaving ? "Saving…" : "Save Silver Sell Price"}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    setSilverSellInput("");
                    setSilverSellError("");
                    setSilverSellSaving(true);
                    try {
                      await saAPI.updateSilverPriceDifference({
                        diff_silver: 0,
                      });
                      showToast(
                        "Silver sell price reset to 0. All shop admins notified.",
                      );
                      fetchPrices(true);
                    } catch (err) {
                      showToast(
                        err.response?.data?.message ||
                          "Failed to reset silver sell price.",
                        "error",
                      );
                    } finally {
                      setSilverSellSaving(false);
                    }
                  }}
                  className="px-5 py-3 border border-gray-200 hover:bg-gray-50 text-gray-600 font-semibold text-sm rounded-xl transition"
                >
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
              Buy price = what your shop pays when a customer sells silver to
              you. Usually a negative difference (below market). Saving notifies
              all active shop admins.
            </div>
            <form onSubmit={handleSilverBuyUpdate}>
              <div className="flex flex-wrap gap-6">
                <DiffField
                  label="Silver Buy Difference (PKR / tola)"
                  value={silverBuyInput}
                  onChange={(v) => {
                    setSilverBuyInput(v);
                    if (silverBuyError) setSilverBuyError("");
                  }}
                  livePrice={silverPKR}
                  error={silverBuyError}
                  accentColor="blue"
                />
              </div>
              <div className="mt-6 flex items-center gap-3 flex-wrap">
                <button
                  type="submit"
                  disabled={silverBuySaving}
                  className="px-7 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold text-sm rounded-xl shadow-sm transition"
                >
                  {silverBuySaving ? "Saving…" : "Save Silver Buy Price"}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    setSilverBuyInput("");
                    setSilverBuyError("");
                    setSilverBuySaving(true);
                    try {
                      await saAPI.updateSilverPriceDifference({
                        buy_diff_silver: 0,
                      });
                      showToast(
                        "Silver buy price reset to 0. All shop admins notified.",
                      );
                      fetchPrices(true);
                    } catch (err) {
                      showToast(
                        err.response?.data?.message ||
                          "Failed to reset silver buy price.",
                        "error",
                      );
                    } finally {
                      setSilverBuySaving(false);
                    }
                  }}
                  className="px-5 py-3 border border-gray-200 hover:bg-gray-50 text-gray-600 font-semibold text-sm rounded-xl transition"
                >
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
            <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 shrink-0">
              <IconCurrency />
            </div>
            <div className="flex-1">
              <h2 className="text-base font-bold text-gray-900">
                Currency Exchange Rates
              </h2>
              <p className="text-sm text-gray-500 mt-0.5">
                Live interbank rates · Set sell & buy differences separately.
              </p>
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
                Sell rate = the rate at which customers buy foreign currency
                from you (customer pays this rate).
              </p>
            </div>

            {/* Action Buttons */}
            <div className="px-6 py-4 bg-gray-50/50 border-b border-gray-100 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={handleCurrencySellResetAll}
                disabled={
                  currencySellUpdateAllSaving || currencySellResetAllSaving
                }
                className="px-4 py-2 border border-gray-300 bg-white hover:bg-gray-50 text-gray-600 font-semibold text-sm rounded-xl transition disabled:opacity-50"
              >
                {currencySellResetAllSaving ? "Resetting…" : "Reset All to 0"}
              </button>
              <button
                type="button"
                onClick={handleCurrencySellUpdateAll}
                disabled={
                  currencySellUpdateAllSaving || currencySellResetAllSaving
                }
                className="px-6 py-2 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white font-bold text-sm rounded-xl shadow-sm transition"
              >
                {currencySellUpdateAllSaving
                  ? "Updating…"
                  : "Update All Sell Rates"}
              </button>
            </div>

            {/* Desktop */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    {[
                      "Currency",
                      "Live Rate (PKR)",
                      "Sell Difference",
                      "Your Sell Rate (PKR)",
                      "Gold 24K / tola",
                      "Action",
                    ].map((h) => (
                      <th
                        key={h}
                        className="text-left px-5 py-3.5 text-xs font-bold uppercase tracking-widest text-gray-400 whitespace-nowrap"
                      >
                        {h}
                      </th>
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
                      goldPKR_24k={goldPKR_24k}
                      inputVal={currencySellForm[code] ?? ""}
                      accentColor="amber"
                      error={currencySellErrors[code]}
                      saving={currencySellSaving[code]}
                      onInputChange={(v) => {
                        setCurrencySellForm((f) => ({ ...f, [code]: v }));
                        if (currencySellErrors[code])
                          setCurrencySellErrors((e) => ({ ...e, [code]: "" }));
                      }}
                      onSave={() => handleCurrencySellUpdate(code)}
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
                  goldPKR_24k={goldPKR_24k}
                  inputVal={currencySellForm[code] ?? ""}
                  accentColor="amber"
                  saving={currencySellSaving[code]}
                  onInputChange={(v) =>
                    setCurrencySellForm((f) => ({ ...f, [code]: v }))
                  }
                  onSave={() => handleCurrencySellUpdate(code)}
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
                Buy rate = the rate at which your shop buys foreign currency
                from customers (shop pays this rate to customer). Usually lower
                than the sell rate.
              </p>
            </div>

            {/* Action Buttons */}
            <div className="px-6 py-4 bg-gray-50/50 border-b border-gray-100 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={handleCurrencyBuyResetAll}
                disabled={
                  currencyBuyUpdateAllSaving || currencyBuyResetAllSaving
                }
                className="px-4 py-2 border border-gray-300 bg-white hover:bg-gray-50 text-gray-600 font-semibold text-sm rounded-xl transition disabled:opacity-50"
              >
                {currencyBuyResetAllSaving ? "Resetting…" : "Reset All to 0"}
              </button>
              <button
                type="button"
                onClick={handleCurrencyBuyUpdateAll}
                disabled={
                  currencyBuyUpdateAllSaving || currencyBuyResetAllSaving
                }
                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-sm rounded-xl shadow-sm transition"
              >
                {currencyBuyUpdateAllSaving
                  ? "Updating…"
                  : "Update All Buy Rates"}
              </button>
            </div>
            {/* Desktop */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    {[
                      "Currency",
                      "Live Rate (PKR)",
                      "Buy Difference",
                      "Your Buy Rate (PKR)",
                      "Gold 24K / tola",
                      "Action",
                    ].map((h) => (
                      <th
                        key={h}
                        className="text-left px-5 py-3.5 text-xs font-bold uppercase tracking-widest text-gray-400 whitespace-nowrap"
                      >
                        {h}
                      </th>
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
                      goldPKR_24k={goldPKR_24k}
                      inputVal={currencyBuyForm[code] ?? ""}
                      accentColor="blue"
                      error={currencyBuyErrors[code]}
                      saving={currencyBuySaving[code]}
                      onInputChange={(v) => {
                        setCurrencyBuyForm((f) => ({ ...f, [code]: v }));
                        if (currencyBuyErrors[code])
                          setCurrencyBuyErrors((e) => ({ ...e, [code]: "" }));
                      }}
                      onSave={() => handleCurrencyBuyUpdate(code)}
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
                  goldPKR_24k={goldPKR_24k}
                  inputVal={currencyBuyForm[code] ?? ""}
                  accentColor="blue"
                  saving={currencyBuySaving[code]}
                  onInputChange={(v) =>
                    setCurrencyBuyForm((f) => ({ ...f, [code]: v }))
                  }
                  onSave={() => handleCurrencyBuyUpdate(code)}
                  rateLabel="buy"
                />
              ))}
            </div>
          </>
        )}
      </section>

      {/* ── 2. Gold in all currencies ── */}
      {(goldPKR_24k != null || silverPKR != null) && (
        <section>
          {goldPKR_24k != null && (
            <>
              <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">
                Gold 24K in All Currencies (per tola)
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-6">
                {Object.entries(CURRENCY_META).map(([code, meta]) => {
                  const liveRate = rawCurrencies[code]?.rate;
                  if (liveRate == null) return null;
                  return (
                    <div
                      key={code}
                      className="bg-white border border-yellow-100 rounded-2xl p-4 shadow-sm hover:shadow-md transition text-center"
                    >
                      <p className="text-2xl mb-1 leading-none">{meta.flag}</p>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                        {code}
                      </p>
                      <p className="text-lg font-bold text-gray-900 mt-1.5">
                        {meta.symbol}
                        {fmt(goldPKR_24k / liveRate, 2)}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">per tola</p>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {goldPKR_2385k != null && (
            <>
              <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">
                Gold 23.85K in All Currencies (per tola)
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-6">
                {Object.entries(CURRENCY_META).map(([code, meta]) => {
                  const liveRate = rawCurrencies[code]?.rate;
                  if (liveRate == null) return null;
                  return (
                    <div
                      key={code}
                      className="bg-white border border-amber-100 rounded-2xl p-4 shadow-sm hover:shadow-md transition text-center"
                    >
                      <p className="text-2xl mb-1 leading-none">{meta.flag}</p>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                        {code}
                      </p>
                      <p className="text-lg font-bold text-gray-900 mt-1.5">
                        {meta.symbol}
                        {fmt(goldPKR_2385k / liveRate, 2)}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">per tola</p>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {silverPKR != null && (
            <>
              <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">
                Silver 999 in All Currencies (per tola)
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {Object.entries(CURRENCY_META).map(([code, meta]) => {
                  const liveRate = rawCurrencies[code]?.rate;
                  if (liveRate == null) return null;
                  return (
                    <div
                      key={code}
                      className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm hover:shadow-md transition text-center"
                    >
                      <p className="text-2xl mb-1 leading-none">{meta.flag}</p>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                        {code}
                      </p>
                      <p className="text-lg font-bold text-gray-900 mt-1.5">
                        {meta.symbol}
                        {fmt(silverPKR / liveRate, 2)}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">per tola</p>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </section>
      )}

      <Toast
        msg={toast.msg}
        type={toast.type}
        onClose={() => setToast({ msg: "", type: "success" })}
      />
    </div>
  );
}
