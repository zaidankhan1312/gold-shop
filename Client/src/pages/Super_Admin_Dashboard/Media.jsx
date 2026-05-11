import { useState, useEffect, useCallback, useRef } from "react";
import * as saAPI from "../../services/superAdminApi";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmt = (n, digits = 0) =>
  n != null && !isNaN(Number(n))
    ? Number(n).toLocaleString("en-PK", {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      })
    : "—";

const fmtDate = (d) =>
  d
    ? new Date(d).toLocaleDateString("en-PK", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "—";

// ─── Icon helper ──────────────────────────────────────────────────────────────

const Ico = ({ d, className = "w-4 h-4" }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
    <path strokeLinecap="round" strokeLinejoin="round" d={d} />
  </svg>
);

const ICONS = {
  refresh:  "M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15",
  upload:   "M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12",
  trash:    "M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16",
  image:    "M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z",
  close:    "M6 18L18 6M6 6l12 12",
  alert:    "M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z",
  check:    "M5 13l4 4L19 7",
  eye:      "M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z",
  eyeOff:   "M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21",
  filter:   "M3 4a1 1 0 011-1h16a1 1 0 011 1v2a1 1 0 01-.293.707L13 13.414V19a1 1 0 01-.553.894l-4 2A1 1 0 017 21v-7.586L3.293 6.707A1 1 0 013 6V4z",
  weight:   "M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3",
  tag:      "M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z",
  home:     "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6",
  users:    "M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z",
  x:        "M6 18L18 6M6 6l12 12",
};

// ─── Toast ────────────────────────────────────────────────────────────────────

function Toast({ msg, type, onClose }) {
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(onClose, 4000);
    return () => clearTimeout(t);
  }, [msg, onClose]);
  if (!msg) return null;
  return (
    <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl text-sm font-semibold max-w-sm
      ${type === "error" ? "bg-red-600 text-white" : "bg-emerald-600 text-white"}`}>
      <Ico d={type === "error" ? ICONS.alert : ICONS.check} className="w-4 h-4 shrink-0" />
      <span className="flex-1">{msg}</span>
      <button onClick={onClose} className="opacity-70 hover:opacity-100 text-lg leading-none ml-1">×</button>
    </div>
  );
}

// ─── Confirm dialog ───────────────────────────────────────────────────────────

function ConfirmDialog({ open, onConfirm, onCancel, loading }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-sm p-6 space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-red-50 flex items-center justify-center mx-auto">
          <Ico d={ICONS.trash} className="w-6 h-6 text-red-500" />
        </div>
        <div className="text-center">
          <p className="font-bold text-gray-900 text-lg">Delete Picture?</p>
          <p className="text-sm text-gray-500 mt-1">This picture will be removed. This cannot be undone.</p>
        </div>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50 transition">
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white bg-red-600 hover:bg-red-700 transition disabled:opacity-60"
          >
            {loading ? "Deleting…" : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Image lightbox ───────────────────────────────────────────────────────────

function Lightbox({ picture, onClose }) {
  if (!picture) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" />
      <div className="relative max-w-3xl w-full" onClick={(e) => e.stopPropagation()}>
        <button
          onClick={onClose}
          className="absolute -top-10 right-0 text-white/80 hover:text-white transition"
        >
          <Ico d={ICONS.close} className="w-6 h-6" />
        </button>
        <img
          src={picture.imageUrl}
          alt={picture.title ?? "Picture"}
          className="w-full max-h-[80vh] object-contain rounded-2xl"
        />
        {(picture.title || picture.description) && (
          <div className="mt-3 text-center">
            {picture.title && <p className="text-white font-bold">{picture.title}</p>}
            {picture.description && <p className="text-white/70 text-sm mt-0.5">{picture.description}</p>}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Upload modal ─────────────────────────────────────────────────────────────

const EMPTY_FORM = {
  title: "",
  description: "",
  type: "gold",
  weight: "",
  price: "",
  showOnHomePage: true,
  showToAdmins: true,
};

function UploadModal({ open, onClose, onUploaded, showToast }) {
  const [form, setForm]         = useState(EMPTY_FORM);
  const [file, setFile]         = useState(null);
  const [preview, setPreview]   = useState(null);
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors]     = useState({});
  const fileInputRef            = useRef();

  useEffect(() => {
    if (!open) {
      setForm(EMPTY_FORM);
      setFile(null);
      setPreview(null);
      setErrors({});
    }
  }, [open]);

  const handleFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      setErrors((er) => ({ ...er, file: "Please select an image file." }));
      return;
    }
    setFile(f);
    setErrors((er) => ({ ...er, file: "" }));
    const reader = new FileReader();
    reader.onload = (ev) => setPreview(ev.target.result);
    reader.readAsDataURL(f);
  };

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const toggle = (k) => () => setForm((f) => ({ ...f, [k]: !f[k] }));

  const validate = () => {
    const errs = {};
    if (!file) errs.file = "Please select an image.";
    if (form.weight !== "" && isNaN(Number(form.weight))) errs.weight = "Must be a number";
    if (form.price  !== "" && isNaN(Number(form.price)))  errs.price  = "Must be a number";
    setErrors(errs);
    return !Object.keys(errs).length;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("image", file);
      // All optional fields — only append if non-empty (backend uses || null)
      if (form.title)       fd.append("title",       form.title.trim());
      if (form.description) fd.append("description", form.description.trim());
      fd.append("type", form.type);
      if (form.weight !== "") fd.append("weight", form.weight);
      if (form.price  !== "") fd.append("price",  form.price);
      // Backend checks !== 'false' so pass string
      fd.append("showOnHomePage", String(form.showOnHomePage));
      fd.append("showToAdmins",   String(form.showToAdmins));

      await saAPI.uploadPicture(fd);
      showToast("Picture uploaded successfully.");
      onUploaded();
      onClose();
    } catch (err) {
      showToast(err.response?.data?.message || "Upload failed.", "error");
    } finally {
      setUploading(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center p-4 overflow-y-auto">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-xl my-8">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600">
              <Ico d={ICONS.upload} className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-gray-900">Upload Picture</h2>
              <p className="text-xs text-gray-400 mt-0.5">Add to your media library</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-xl hover:bg-gray-100 flex items-center justify-center text-gray-400 transition">
            <Ico d={ICONS.close} className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Image drop zone */}
          <div>
            <label className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-2 block">
              Image <span className="text-red-400">*</span>
            </label>
            {preview ? (
              <div className="relative rounded-2xl overflow-hidden border border-gray-200">
                <img src={preview} alt="Preview" className="w-full h-52 object-cover" />
                <button
                  type="button"
                  onClick={() => { setFile(null); setPreview(null); fileInputRef.current.value = ""; }}
                  className="absolute top-2 right-2 w-8 h-8 rounded-xl bg-black/50 hover:bg-black/70 text-white flex items-center justify-center transition"
                >
                  <Ico d={ICONS.x} className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`w-full h-40 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-2 transition hover:border-amber-400 hover:bg-amber-50/40
                  ${errors.file ? "border-red-400 bg-red-50/30" : "border-gray-200 bg-gray-50/50"}`}
              >
                <Ico d={ICONS.image} className="w-8 h-8 text-gray-300" />
                <p className="text-sm font-semibold text-gray-400">Click to select an image</p>
                <p className="text-xs text-gray-300">JPG, PNG, WEBP supported</p>
              </button>
            )}
            <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFile} className="hidden" />
            {errors.file && <p className="text-xs text-red-500 mt-1 flex items-center gap-1"><Ico d={ICONS.alert} className="w-3 h-3" />{errors.file}</p>}
          </div>

          {/* Title + Description */}
          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-1.5 block">Title <span className="text-gray-300">(optional)</span></label>
              <input
                type="text"
                value={form.title}
                onChange={set("title")}
                placeholder="e.g. 22K Gold Necklace"
                className="w-full px-4 py-2.5 rounded-xl border-2 border-gray-200 focus:border-amber-400 bg-white text-sm font-semibold text-gray-900 focus:outline-none transition placeholder-gray-300"
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-1.5 block">Description <span className="text-gray-300">(optional)</span></label>
              <textarea
                value={form.description}
                onChange={set("description")}
                placeholder="Brief description of this item…"
                rows={2}
                className="w-full px-4 py-2.5 rounded-xl border-2 border-gray-200 focus:border-amber-400 bg-white text-sm font-semibold text-gray-900 focus:outline-none transition placeholder-gray-300 resize-none"
              />
            </div>
          </div>

          {/* Type + Weight + Price */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Type */}
            <div>
              <label className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-1.5 block">Type</label>
              <div className="flex gap-2">
                {["gold", "silver"].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, type: t }))}
                    className={`flex-1 py-2.5 rounded-xl border-2 text-xs font-black capitalize transition
                      ${form.type === t
                        ? t === "gold"
                          ? "border-amber-400 bg-amber-50 text-amber-700"
                          : "border-slate-400 bg-slate-50 text-slate-700"
                        : "border-gray-200 text-gray-400 hover:border-gray-300"}`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
            {/* Weight */}
            <div>
              <label className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-1.5 block">Weight (g) <span className="text-gray-300">(opt)</span></label>
              <input
                type="text"
                inputMode="decimal"
                value={form.weight}
                onChange={(e) => setForm((f) => ({ ...f, weight: e.target.value.replace(/[^0-9.]/g, "") }))}
                placeholder="0.00"
                className={`w-full px-4 py-2.5 rounded-xl border-2 bg-white text-sm font-semibold text-gray-900 focus:outline-none transition placeholder-gray-300
                  ${errors.weight ? "border-red-400" : "border-gray-200 focus:border-amber-400"}`}
              />
              {errors.weight && <p className="text-xs text-red-500 mt-1">{errors.weight}</p>}
            </div>
            {/* Price */}
            <div>
              <label className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-1.5 block">Price (PKR) <span className="text-gray-300">(opt)</span></label>
              <input
                type="text"
                inputMode="decimal"
                value={form.price}
                onChange={(e) => setForm((f) => ({ ...f, price: e.target.value.replace(/[^0-9.]/g, "") }))}
                placeholder="0"
                className={`w-full px-4 py-2.5 rounded-xl border-2 bg-white text-sm font-semibold text-gray-900 focus:outline-none transition placeholder-gray-300
                  ${errors.price ? "border-red-400" : "border-gray-200 focus:border-amber-400"}`}
              />
              {errors.price && <p className="text-xs text-red-500 mt-1">{errors.price}</p>}
            </div>
          </div>

          {/* Visibility toggles */}
          <div>
            <label className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-3 block">Visibility</label>
            <div className="flex flex-col sm:flex-row gap-3">
              {[
                { key: "showOnHomePage", label: "Show on Home Page", icon: ICONS.home,  desc: "Visible to all public visitors" },
                { key: "showToAdmins",   label: "Show to Admins",    icon: ICONS.users, desc: "Visible to shop admins"         },
              ].map(({ key, label, icon, desc }) => (
                <button
                  key={key}
                  type="button"
                  onClick={toggle(key)}
                  className={`flex-1 flex items-center gap-3 px-4 py-3 rounded-xl border-2 text-left transition
                    ${form[key]
                      ? "border-emerald-400 bg-emerald-50"
                      : "border-gray-200 bg-white hover:border-gray-300"}`}
                >
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0
                    ${form[key] ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-400"}`}>
                    <Ico d={icon} className="w-4 h-4" />
                  </div>
                  <div>
                    <p className={`text-xs font-black ${form[key] ? "text-emerald-700" : "text-gray-600"}`}>{label}</p>
                    <p className="text-[10px] text-gray-400 mt-0.5">{desc}</p>
                  </div>
                  <div className={`ml-auto w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0
                    ${form[key] ? "border-emerald-500 bg-emerald-500" : "border-gray-300"}`}>
                    {form[key] && <Ico d={ICONS.check} className="w-3 h-3 text-white" />}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-gray-100">
            <button type="button" onClick={onClose}
              className="px-5 py-2.5 border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50 transition">
              Cancel
            </button>
            <button type="submit" disabled={uploading}
              className="px-7 py-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white font-black text-sm rounded-xl shadow-sm transition">
              {uploading ? "Uploading…" : "Upload Picture"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Picture card ─────────────────────────────────────────────────────────────

function PictureCard({ picture, onDelete, onPreview }) {
  return (
    <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5 group">
      {/* Image */}
      <div
        className="relative h-48 bg-gray-50 cursor-pointer overflow-hidden"
        onClick={() => onPreview(picture)}
      >
        <img
          src={picture.imageUrl}
          alt={picture.title ?? "Picture"}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        {/* Type badge */}
        <span className={`absolute top-2 left-2 px-2.5 py-1 rounded-xl text-[10px] font-black border
          ${picture.type === "gold"
            ? "bg-amber-50/90 text-amber-700 border-amber-200"
            : "bg-slate-50/90 text-slate-700 border-slate-200"}`}>
          {picture.type === "gold" ? "Gold" : "Silver"}
        </span>
        {/* Preview overlay */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
          <div className="opacity-0 group-hover:opacity-100 transition-opacity w-10 h-10 rounded-xl bg-white/90 flex items-center justify-center text-gray-700">
            <Ico d={ICONS.eye} className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="p-4">
        <div className="mb-3">
          <p className="text-sm font-black text-gray-900 truncate">{picture.title ?? <span className="text-gray-300 font-medium">No title</span>}</p>
          {picture.description && (
            <p className="text-xs text-gray-400 mt-0.5 line-clamp-2">{picture.description}</p>
          )}
        </div>

        {/* Meta row */}
        <div className="flex items-center gap-3 text-xs text-gray-400 mb-3 flex-wrap">
          {picture.weight != null && (
            <span className="flex items-center gap-1">
              <Ico d={ICONS.weight} className="w-3 h-3" /> {picture.weight}g
            </span>
          )}
          {picture.price != null && (
            <span className="flex items-center gap-1 text-amber-600 font-semibold">
              <Ico d={ICONS.tag} className="w-3 h-3" /> PKR {fmt(picture.price)}
            </span>
          )}
          <span>{fmtDate(picture.createdAt)}</span>
        </div>

        {/* Visibility chips */}
        <div className="flex gap-1.5 mb-4 flex-wrap">
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold border
            ${picture.showOnHomePage
              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
              : "bg-gray-50 text-gray-400 border-gray-200"}`}>
            <Ico d={ICONS.home} className="w-2.5 h-2.5" />
            {picture.showOnHomePage ? "Home" : "Hidden"}
          </span>
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold border
            ${picture.showToAdmins
              ? "bg-blue-50 text-blue-700 border-blue-200"
              : "bg-gray-50 text-gray-400 border-gray-200"}`}>
            <Ico d={ICONS.users} className="w-2.5 h-2.5" />
            {picture.showToAdmins ? "Admins" : "Hidden"}
          </span>
        </div>

        {/* Delete */}
        <button
          onClick={() => onDelete(picture)}
          className="w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold border border-red-100 transition"
        >
          <Ico d={ICONS.trash} className="w-3.5 h-3.5" /> Delete
        </button>
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function Media() {
  const [pictures, setPictures]     = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError]           = useState("");

  const [uploadOpen, setUploadOpen] = useState(false);
  const [lightbox, setLightbox]     = useState(null);

  const [confirm, setConfirm]       = useState({ open: false, picture: null });
  const [deleting, setDeleting]     = useState(false);

  const [typeFilter, setTypeFilter] = useState("");
  const [visFilter,  setVisFilter]  = useState("");

  const [toast, setToast] = useState({ msg: "", type: "success" });
  const showToast = (msg, type = "success") => setToast({ msg, type });

  // ── Fetch ──────────────────────────────────────────────────────────────────
  const fetchPictures = useCallback(async (isRefresh = false) => {
    setError("");
    isRefresh ? setRefreshing(true) : setLoading(true);
    try {
      const res = await saAPI.getPictures();
      const d = res.data ?? res;
      setPictures(d.pictures ?? []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load pictures.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchPictures(); }, [fetchPictures]);

  // ── Delete ─────────────────────────────────────────────────────────────────
  const handleDelete = async () => {
    const picture = confirm.picture;
    setDeleting(true);
    try {
      await saAPI.deletePicture(picture._id);
      showToast("Picture deleted.");
      setPictures((prev) => prev.filter((p) => p._id !== picture._id));
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to delete picture.", "error");
    } finally {
      setDeleting(false);
      setConfirm({ open: false, picture: null });
    }
  };

  // ── Filter ─────────────────────────────────────────────────────────────────
  const filtered = pictures.filter((p) => {
    const matchType = !typeFilter || p.type === typeFilter;
    const matchVis =
      !visFilter ||
      (visFilter === "home"   && p.showOnHomePage) ||
      (visFilter === "admins" && p.showToAdmins)   ||
      (visFilter === "hidden" && !p.showOnHomePage && !p.showToAdmins);
    return matchType && matchVis;
  });

  const counts = {
    total:  pictures.length,
    gold:   pictures.filter((p) => p.type === "gold").length,
    silver: pictures.filter((p) => p.type === "silver").length,
    home:   pictures.filter((p) => p.showOnHomePage).length,
    admins: pictures.filter((p) => p.showToAdmins).length,
  };

  // ── Guards ─────────────────────────────────────────────────────────────────
  if (loading)
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="relative w-12 h-12">
          <div className="absolute inset-0 rounded-full border-2 border-amber-100" />
          <div className="absolute inset-0 rounded-full border-2 border-t-amber-500 animate-spin" />
        </div>
      </div>
    );

  if (error)
    return (
      <div className="flex flex-col items-center justify-center min-h-96 gap-4 text-center">
        <div className="w-14 h-14 rounded-2xl bg-red-50 flex items-center justify-center text-red-400">
          <Ico d={ICONS.alert} className="w-7 h-7" />
        </div>
        <div>
          <p className="font-black text-gray-900 text-lg">Failed to load media</p>
          <p className="text-sm text-gray-500 mt-1">{error}</p>
        </div>
        <button onClick={() => fetchPictures()} className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-sm font-bold rounded-xl transition">
          Try Again
        </button>
      </div>
    );

  return (
    <div className="space-y-6 pb-12">

      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">Media Library</h1>
          <p className="text-sm text-gray-500 mt-0.5">{counts.total} picture{counts.total !== 1 ? "s" : ""} uploaded by you</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => fetchPictures(true)}
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-sm font-semibold text-gray-700 shadow-sm transition disabled:opacity-50"
          >
            <Ico d={ICONS.refresh} className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
          <button
            onClick={() => setUploadOpen(true)}
            className="flex items-center gap-2 px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-black shadow-sm transition"
          >
            <Ico d={ICONS.upload} className="w-4 h-4" />
            Upload Picture
          </button>
        </div>
      </div>

      {/* ── Stats strip ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Total",   count: counts.total,  color: "text-gray-900",    bg: "bg-white border-gray-200"           },
          { label: "Gold",    count: counts.gold,   color: "text-amber-700",   bg: "bg-amber-50 border-amber-200"       },
          { label: "Silver",  count: counts.silver, color: "text-slate-700",   bg: "bg-slate-50 border-slate-200"       },
          { label: "On Home", count: counts.home,   color: "text-emerald-700", bg: "bg-emerald-50 border-emerald-200"   },
        ].map(({ label, count, color, bg }) => (
          <div key={label} className={`rounded-2xl border ${bg} px-4 py-3 text-center`}>
            <p className={`text-2xl font-black ${color}`}>{count}</p>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* ── Filters ── */}
      <div className="flex flex-wrap gap-2">
        {/* Type filter */}
        {[
          { val: "",       label: "All Types" },
          { val: "gold",   label: "Gold"      },
          { val: "silver", label: "Silver"    },
        ].map(({ val, label }) => (
          <button
            key={val}
            onClick={() => setTypeFilter(val)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition border
              ${typeFilter === val
                ? "bg-amber-500 text-white border-amber-500"
                : "bg-white border-gray-200 text-gray-500 hover:border-amber-300"}`}
          >
            {label}
          </button>
        ))}

        <div className="w-px bg-gray-200 mx-1 self-stretch" />

        {/* Visibility filter */}
        {[
          { val: "",       label: "All Visibility" },
          { val: "home",   label: "On Home Page"   },
          { val: "admins", label: "Shown to Admins" },
          { val: "hidden", label: "Fully Hidden"    },
        ].map(({ val, label }) => (
          <button
            key={val}
            onClick={() => setVisFilter(val)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition border
              ${visFilter === val
                ? "bg-gray-900 text-white border-gray-900"
                : "bg-white border-gray-200 text-gray-500 hover:border-gray-400"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ── Grid ── */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-gray-100 shadow-sm">
          <div className="w-16 h-16 rounded-3xl bg-gray-50 flex items-center justify-center mx-auto mb-4 text-gray-200 p-4">
            <Ico d={ICONS.image} className="w-full h-full" />
          </div>
          <p className="font-bold text-gray-600">
            {typeFilter || visFilter ? "No pictures match your filters" : "No pictures uploaded yet"}
          </p>
          <p className="text-sm text-gray-400 mt-1">
            {typeFilter || visFilter
              ? "Try changing the filters above"
              : "Click 'Upload Picture' to add your first image"}
          </p>
          {!typeFilter && !visFilter && (
            <button
              onClick={() => setUploadOpen(true)}
              className="mt-4 flex items-center gap-2 px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-sm font-bold rounded-xl transition mx-auto"
            >
              <Ico d={ICONS.upload} className="w-4 h-4" /> Upload Picture
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((picture) => (
            <PictureCard
              key={picture._id}
              picture={picture}
              onDelete={(p) => setConfirm({ open: true, picture: p })}
              onPreview={(p) => setLightbox(p)}
            />
          ))}
        </div>
      )}

      {filtered.length > 0 && (
        <p className="text-xs text-gray-400 text-center">
          Showing {filtered.length} of {counts.total} picture{counts.total !== 1 ? "s" : ""}
        </p>
      )}

      {/* ── Modals ── */}
      <UploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onUploaded={() => fetchPictures(true)}
        showToast={showToast}
      />

      <Lightbox picture={lightbox} onClose={() => setLightbox(null)} />

      <ConfirmDialog
        open={confirm.open}
        onConfirm={handleDelete}
        onCancel={() => setConfirm({ open: false, picture: null })}
        loading={deleting}
      />

      <Toast msg={toast.msg} type={toast.type} onClose={() => setToast({ msg: "", type: "success" })} />
    </div>
  );
}