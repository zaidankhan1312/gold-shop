// frontend/src/pages/Admin_Dashboard/Pictures.jsx
import { useState, useEffect, useCallback } from 'react';
import * as adminAPI from '../../services/adminApi';
import { 
  HiOutlineRefresh, 
  HiOutlineUpload, 
  HiOutlineTrash, 
  HiOutlineEye, 
  HiOutlinePhotograph, 
  HiOutlineExclamationCircle, 
  HiOutlineCheck,
  HiOutlineX,
  HiOutlineHome,
  HiOutlineUsers,
  HiOutlinePencil,
  HiOutlineSave
} from 'react-icons/hi';

const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-PK', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';

// Toast Component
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
      {type === 'error' ? <HiOutlineExclamationCircle className="w-4 h-4" /> : <HiOutlineCheck className="w-4 h-4" />}
      <span className="flex-1">{msg}</span>
      <button onClick={onClose} className="opacity-70 hover:opacity-100 text-lg leading-none">×</button>
    </div>
  );
}

// Delete Confirm Modal
function DeleteConfirmModal({ open, onClose, onConfirm, loading }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4">
        <div className="text-center">
          <div className="w-12 h-12 rounded-2xl bg-red-50 flex items-center justify-center mx-auto mb-3">
            <HiOutlineTrash className="w-6 h-6 text-red-500" />
          </div>
          <p className="font-bold text-gray-900 text-lg">Delete Picture?</p>
          <p className="text-sm text-gray-500 mt-1">This action cannot be undone.</p>
        </div>
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50">
            Cancel
          </button>
          <button onClick={onConfirm} disabled={loading}
            className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white bg-red-500 hover:bg-red-600 disabled:opacity-60">
            {loading ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}

// Image Preview Modal (Lightbox)
function LightboxModal({ picture, onClose }) {
  if (!picture) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" />
      <div className="relative max-w-4xl w-full" onClick={(e) => e.stopPropagation()}>
        <button
          onClick={onClose}
          className="absolute -top-12 right-0 text-white/80 hover:text-white transition"
        >
          <HiOutlineX className="w-6 h-6" />
        </button>
        <img
          src={picture.imageUrl}
          alt={picture.title ?? 'Picture'}
          className="w-full max-h-[80vh] object-contain rounded-2xl"
        />
        {(picture.title || picture.description) && (
          <div className="mt-4 text-center">
            {picture.title && <p className="text-white font-bold text-lg">{picture.title}</p>}
            {picture.description && <p className="text-white/70 text-sm mt-1">{picture.description}</p>}
          </div>
        )}
      </div>
    </div>
  );
}

// Upload Modal
function UploadModal({ open, onClose, onUpload, uploading }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!open) {
      setSelectedFile(null);
      setPreview(null);
      setTitle('');
      setDescription('');
      setErrors({});
    }
  }, [open]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrors({ file: 'Please select an image file' });
      return;
    }
    setErrors({});
    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setPreview(ev.target.result);
    reader.readAsDataURL(file);
  };

  const handleSubmit = () => {
    if (!selectedFile) {
      setErrors({ file: 'Please select an image' });
      return;
    }
    onUpload(selectedFile, title, description);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
              <HiOutlineUpload className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-black text-gray-900">Upload Picture</h2>
              <p className="text-xs text-gray-400">Add to your media library</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-xl hover:bg-gray-100 flex items-center justify-center text-gray-400">
            <HiOutlineX className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Image Preview Area */}
          <div>
            <label className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-2 block">Image *</label>
            {preview ? (
              <div className="relative rounded-xl overflow-hidden border border-gray-200">
                <img src={preview} alt="Preview" className="w-full h-48 object-cover" />
                <button
                  type="button"
                  onClick={() => { setSelectedFile(null); setPreview(null); }}
                  className="absolute top-2 right-2 w-8 h-8 rounded-xl bg-black/50 hover:bg-black/70 text-white flex items-center justify-center transition"
                >
                  <HiOutlineX className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50/50 cursor-pointer hover:border-amber-400 hover:bg-amber-50/30 transition">
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <HiOutlinePhotograph className="w-10 h-10 text-gray-300 mb-2" />
                  <p className="text-sm text-gray-400 font-medium">Click to upload</p>
                  <p className="text-xs text-gray-300">PNG, JPG, WEBP up to 5MB</p>
                </div>
                <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
              </label>
            )}
            {errors.file && <p className="text-xs text-red-500 mt-1">{errors.file}</p>}
          </div>

          {/* Title */}
          <div>
            <label className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-1.5 block">
              Title <span className="text-gray-300 font-normal normal-case">(optional)</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., 22K Gold Necklace"
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20 transition"
            />
          </div>

          {/* Description */}
          <div>
            <label className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-1.5 block">
              Description <span className="text-gray-300 font-normal normal-case">(optional)</span>
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief description of this item..."
              rows={3}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20 transition resize-none"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-2">
            <button onClick={onClose} className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50 transition">
              Cancel
            </button>
            <button onClick={handleSubmit} disabled={!selectedFile || uploading}
              className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white font-bold text-sm transition">
              {uploading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Uploading...
                </span>
              ) : (
                'Upload Picture'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Edit Modal
function EditModal({ open, onClose, onUpdate, picture, updating }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState('gold');
  const [weight, setWeight] = useState('');
  const [price, setPrice] = useState('');
  const [showOnHomePage, setShowOnHomePage] = useState(true);
  const [showToAdmins, setShowToAdmins] = useState(true);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (open && picture) {
      setTitle(picture.title || '');
      setDescription(picture.description || '');
      setType(picture.type || 'gold');
      setWeight(picture.weight?.toString() || '');
      setPrice(picture.price?.toString() || '');
      setShowOnHomePage(picture.showOnHomePage !== false);
      setShowToAdmins(picture.showToAdmins !== false);
      setErrors({});
    }
  }, [open, picture]);

  const handleSubmit = () => {
    const updateData = {};
    if (title !== picture?.title) updateData.title = title || null;
    if (description !== picture?.description) updateData.description = description || null;
    if (type !== picture?.type) updateData.type = type;
    if (weight !== (picture?.weight?.toString() || '')) updateData.weight = weight ? Number(weight) : null;
    if (price !== (picture?.price?.toString() || '')) updateData.price = price ? Number(price) : null;
    if (showOnHomePage !== (picture?.showOnHomePage !== false)) updateData.showOnHomePage = showOnHomePage;
    if (showToAdmins !== (picture?.showToAdmins !== false)) updateData.showToAdmins = showToAdmins;

    if (Object.keys(updateData).length === 0) {
      onClose();
      return;
    }
    onUpdate(picture._id, updateData);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
              <HiOutlinePencil className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-black text-gray-900">Edit Picture</h2>
              <p className="text-xs text-gray-400">Update picture details</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-xl hover:bg-gray-100 flex items-center justify-center text-gray-400">
            <HiOutlineX className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Current Image Preview */}
          {picture?.imageUrl && (
            <div>
              <label className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-2 block">Current Image</label>
              <div className="rounded-xl overflow-hidden border border-gray-200">
                <img src={picture.imageUrl} alt={picture.title || 'Picture'} className="w-full h-32 object-cover" />
              </div>
              <p className="text-xs text-gray-400 mt-1">* To change image, delete and upload new one</p>
            </div>
          )}

          {/* Title */}
          <div>
            <label className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-1.5 block">
              Title <span className="text-gray-300 font-normal normal-case">(optional)</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., 22K Gold Necklace"
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20 transition"
            />
          </div>

          {/* Description */}
          <div>
            <label className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-1.5 block">
              Description <span className="text-gray-300 font-normal normal-case">(optional)</span>
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief description of this item..."
              rows={3}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20 transition resize-none"
            />
          </div>

          {/* Type */}
          <div>
            <label className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-1.5 block">Type</label>
            <div className="flex gap-2">
              {['gold', 'silver'].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-bold capitalize transition border-2 ${
                    type === t
                      ? t === 'gold'
                        ? 'border-amber-400 bg-amber-50 text-amber-700'
                        : 'border-slate-400 bg-slate-50 text-slate-700'
                      : 'border-gray-200 text-gray-400 hover:border-gray-300'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Weight & Price */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-1.5 block">Weight (g)</label>
              <input
                type="number"
                step="0.01"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                placeholder="0.00"
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-amber-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-1.5 block">Price (PKR)</label>
              <input
                type="number"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="0"
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          {/* Visibility Toggles */}
          <div>
            <label className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-3 block">Visibility</label>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => setShowOnHomePage(!showOnHomePage)}
                className={`flex-1 flex items-center gap-3 px-4 py-3 rounded-xl border-2 text-left transition
                  ${showOnHomePage ? 'border-emerald-400 bg-emerald-50' : 'border-gray-200 bg-white hover:border-gray-300'}`}
              >
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0
                  ${showOnHomePage ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-400'}`}>
                  <HiOutlineHome className="w-4 h-4" />
                </div>
                <div>
                  <p className={`text-xs font-black ${showOnHomePage ? 'text-emerald-700' : 'text-gray-600'}`}>Show on Home Page</p>
                  <p className="text-[10px] text-gray-400 mt-0.5">Visible to all public visitors</p>
                </div>
                <div className={`ml-auto w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0
                  ${showOnHomePage ? 'border-emerald-500 bg-emerald-500' : 'border-gray-300'}`}>
                  {showOnHomePage && <HiOutlineCheck className="w-3 h-3 text-white" />}
                </div>
              </button>

              <button
                type="button"
                onClick={() => setShowToAdmins(!showToAdmins)}
                className={`flex-1 flex items-center gap-3 px-4 py-3 rounded-xl border-2 text-left transition
                  ${showToAdmins ? 'border-blue-400 bg-blue-50' : 'border-gray-200 bg-white hover:border-gray-300'}`}
              >
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0
                  ${showToAdmins ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-400'}`}>
                  <HiOutlineUsers className="w-4 h-4" />
                </div>
                <div>
                  <p className={`text-xs font-black ${showToAdmins ? 'text-blue-700' : 'text-gray-600'}`}>Show to Admins</p>
                  <p className="text-[10px] text-gray-400 mt-0.5">Visible to all shop admins</p>
                </div>
                <div className={`ml-auto w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0
                  ${showToAdmins ? 'border-blue-500 bg-blue-500' : 'border-gray-300'}`}>
                  {showToAdmins && <HiOutlineCheck className="w-3 h-3 text-white" />}
                </div>
              </button>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-2">
            <button onClick={onClose} className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50 transition">
              Cancel
            </button>
            <button onClick={handleSubmit} disabled={updating}
              className="flex-1 py-2.5 rounded-xl bg-blue-500 hover:bg-blue-600 disabled:opacity-60 text-white font-bold text-sm transition flex items-center justify-center gap-2">
              {updating ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Saving...
                </span>
              ) : (
                <>
                  <HiOutlineSave className="w-4 h-4" />
                  Save Changes
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Picture Card Component
function PictureCard({ picture, onView, onEdit, onDelete }) {
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    await onDelete(picture._id);
    setDeleting(false);
  };

  return (
    <div className="group bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
      {/* Image */}
      <div 
        className="relative h-52 bg-gray-100 cursor-pointer overflow-hidden"
        onClick={() => onView(picture)}
      >
        <img 
          src={picture.imageUrl} 
          alt={picture.title || 'Picture'} 
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        {/* Overlay */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
          <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
            <div className="w-10 h-10 rounded-xl bg-white/90 flex items-center justify-center text-gray-700 shadow-lg">
              <HiOutlineEye className="w-5 h-5" />
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        <div className="mb-2">
          <p className="font-black text-gray-900 truncate">
            {picture.title || <span className="text-gray-400 font-medium">Untitled</span>}
          </p>
          {picture.description && (
            <p className="text-xs text-gray-400 mt-1 line-clamp-2">{picture.description}</p>
          )}
        </div>

        {/* Meta Info */}
        <div className="flex items-center justify-between text-xs text-gray-400 mb-3">
          <span>{fmtDate(picture.createdAt)}</span>
          {picture.type && (
            <span className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${
              picture.type === 'gold' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-600'
            }`}>
              {picture.type === 'gold' ? 'Gold' : 'Silver'}
            </span>
          )}
        </div>

        {/* Visibility Badges */}
        <div className="flex gap-1.5 mb-3">
          {picture.showOnHomePage && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <HiOutlineHome className="w-2.5 h-2.5" />
              Home
            </span>
          )}
          {picture.showToAdmins && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
              <HiOutlineUsers className="w-2.5 h-2.5" />
              Admins
            </span>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2">
          <button
            onClick={() => onEdit(picture)}
            className="flex-1 flex items-center justify-center gap-2 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-600 text-xs font-bold border border-blue-100 transition"
          >
            <HiOutlinePencil className="w-3.5 h-3.5" />
            Edit
          </button>
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="flex-1 flex items-center justify-center gap-2 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold border border-red-100 transition disabled:opacity-50"
          >
            {deleting ? (
              <span className="w-3.5 h-3.5 border-2 border-red-400 border-t-red-600 rounded-full animate-spin" />
            ) : (
              <HiOutlineTrash className="w-3.5 h-3.5" />
            )}
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminPictures() {
  const [pictures, setPictures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [uploadModal, setUploadModal] = useState(false);
  const [editModal, setEditModal] = useState(false);
  const [selectedPicture, setSelectedPicture] = useState(null);
  const [lightbox, setLightbox] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState({ open: false, id: null });
  const [uploading, setUploading] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [toast, setToast] = useState({ msg: '', type: 'success' });

  const showToast = (msg, type = 'success') => setToast({ msg, type });

  const fetchPictures = useCallback(async (isRefresh = false) => {
    isRefresh ? setRefreshing(true) : setLoading(true);
    try {
      const res = await adminAPI.getPictures();
      setPictures(res.data?.pictures || []);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load pictures', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchPictures(); }, [fetchPictures]);

  const handleUpload = async (file, title, description) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('image', file);
      if (title) formData.append('title', title);
      if (description) formData.append('description', description);
      formData.append('showOnHomePage', 'true');
      formData.append('showToAdmins', 'true');

      await adminAPI.uploadPicture(formData);
      showToast('Picture uploaded successfully');
      fetchPictures(true);
      setUploadModal(false);
    } catch (err) {
      showToast(err.response?.data?.message || 'Upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleUpdate = async (id, updateData) => {
    setUpdating(true);
    try {
      await adminAPI.updatePicture(id, updateData);
      showToast('Picture updated successfully');
      fetchPictures(true);
      setEditModal(false);
      setSelectedPicture(null);
    } catch (err) {
      showToast(err.response?.data?.message || 'Update failed', 'error');
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await adminAPI.deletePicture(id);
      showToast('Picture deleted');
      fetchPictures(true);
      setDeleteConfirm({ open: false, id: null });
    } catch (err) {
      showToast(err.response?.data?.message || 'Delete failed', 'error');
    }
  };

  const handleEditClick = (picture) => {
    setSelectedPicture(picture);
    setEditModal(true);
  };

  const counts = {
    total: pictures.length,
    home: pictures.filter(p => p.showOnHomePage).length,
    admins: pictures.filter(p => p.showToAdmins).length,
    gold: pictures.filter(p => p.type === 'gold').length,
    silver: pictures.filter(p => p.type === 'silver').length,
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="relative w-12 h-12">
          <div className="absolute inset-0 rounded-full border-2 border-amber-100" />
          <div className="absolute inset-0 rounded-full border-2 border-t-amber-500 animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">Media Library</h1>
          <p className="text-sm text-gray-500 mt-0.5">Manage your shop images and gallery</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => fetchPictures(true)}
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-sm font-semibold text-gray-700 shadow-sm transition disabled:opacity-50"
          >
            <HiOutlineRefresh className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>
          <button
            onClick={() => setUploadModal(true)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-black shadow-sm transition"
          >
            <HiOutlineUpload className="w-4 h-4" />
            Upload Picture
          </button>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: 'Total', count: counts.total, color: 'text-gray-900', bg: 'bg-white border-gray-200' },
          { label: 'Gold', count: counts.gold, color: 'text-amber-700', bg: 'bg-amber-50 border-amber-200' },
          { label: 'Silver', count: counts.silver, color: 'text-slate-700', bg: 'bg-slate-50 border-slate-200' },
          { label: 'On Home', count: counts.home, color: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-200' },
          { label: 'To Admins', count: counts.admins, color: 'text-blue-700', bg: 'bg-blue-50 border-blue-200' },
        ].map(({ label, count, color, bg }) => (
          <div key={label} className={`rounded-2xl border ${bg} px-4 py-3 text-center`}>
            <p className={`text-2xl font-black ${color}`}>{count}</p>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Pictures Grid */}
      {pictures.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-gray-100 shadow-sm">
          <div className="w-20 h-20 rounded-3xl bg-gray-50 flex items-center justify-center mx-auto mb-4">
            <HiOutlinePhotograph className="w-10 h-10 text-gray-300" />
          </div>
          <p className="font-bold text-gray-600 text-lg">No pictures uploaded yet</p>
          <p className="text-sm text-gray-400 mt-1">Upload your first image to get started</p>
          <button
            onClick={() => setUploadModal(true)}
            className="mt-4 px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-sm font-bold rounded-xl transition inline-flex items-center gap-2"
          >
            <HiOutlineUpload className="w-4 h-4" />
            Upload Picture
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {pictures.map((picture) => (
            <PictureCard
              key={picture._id}
              picture={picture}
              onView={setLightbox}
              onEdit={handleEditClick}
              onDelete={(id) => setDeleteConfirm({ open: true, id })}
            />
          ))}
        </div>
      )}

      {/* Showing Count */}
      {pictures.length > 0 && (
        <p className="text-xs text-gray-400 text-center">
          Showing {pictures.length} picture{pictures.length !== 1 ? 's' : ''}
        </p>
      )}

      {/* Modals */}
      <UploadModal
        open={uploadModal}
        onClose={() => setUploadModal(false)}
        onUpload={handleUpload}
        uploading={uploading}
      />

      <EditModal
        open={editModal}
        onClose={() => {
          setEditModal(false);
          setSelectedPicture(null);
        }}
        onUpdate={handleUpdate}
        picture={selectedPicture}
        updating={updating}
      />

      <LightboxModal
        picture={lightbox}
        onClose={() => setLightbox(null)}
      />

      <DeleteConfirmModal
        open={deleteConfirm.open}
        onClose={() => setDeleteConfirm({ open: false, id: null })}
        onConfirm={() => handleDelete(deleteConfirm.id)}
        loading={false}
      />

      <Toast msg={toast.msg} type={toast.type} onClose={() => setToast({ msg: '', type: 'success' })} />
    </div>
  );
}