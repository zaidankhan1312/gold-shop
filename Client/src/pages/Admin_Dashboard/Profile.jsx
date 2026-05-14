// frontend/src/pages/Admin_Dashboard/Profile.jsx
import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../services/api';
import * as adminAPI from '../../services/adminApi';
import { 
  HiOutlineUser, 
  HiOutlineMail, 
  HiOutlineLockClosed, 
  HiOutlineCheck, 
  HiOutlineExclamationCircle, 
  HiOutlineEye, 
  HiOutlineEyeOff,
  HiOutlinePhotograph,
  HiOutlinePhone,
  HiOutlineLocationMarker,
  HiOutlineOfficeBuilding,
  HiOutlineSave,
  HiOutlineRefresh
} from 'react-icons/hi';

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

export default function AdminProfile() {
  const { user, setUser } = useAuth();
  
  // Profile form state
  const [profileForm, setProfileForm] = useState({ 
    name: '', 
    email: '', 
    shopName: '', 
    phoneNumber: '', 
    whatsappNumber: '', 
    address: '', 
    city: '' 
  });
  const [profileSaving, setProfileSaving] = useState(false);
  const [error, setError] = useState('');
  
  // Logo states
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);
  
  // Password form state
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwErrors, setPwErrors] = useState({});
  const [pwSaving, setPwSaving] = useState(false);
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  
  const [toast, setToast] = useState({ msg: '', type: 'success' });
  const [loading, setLoading] = useState(true);
  const [shopInfo, setShopInfo] = useState(null);

  const showToast = (msg, type = 'success') => setToast({ msg, type });

  // Fetch shop data
  const fetchShopData = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const res = await adminAPI.getDashboard();
      const data = res.data;
      setShopInfo(data.shopInfo);
      
      // Set shop form from API
      const shop = data.shopInfo;
      setProfileForm({
        name: user?.name || '',
        email: user?.email || '',
        shopName: shop?.shopName || '',
        phoneNumber: shop?.phoneNumber || '',
        whatsappNumber: shop?.whatsappNumber || '',
        address: shop?.address || '',
        city: shop?.city || '',
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load shop data');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchShopData();
  }, [fetchShopData]);

  const getInitials = (name) => name ? name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) : '?';

  // Handle profile/shop update
  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setProfileSaving(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('shopName', profileForm.shopName);
      formData.append('phoneNumber', profileForm.phoneNumber);
      if (profileForm.whatsappNumber) formData.append('whatsappNumber', profileForm.whatsappNumber);
      if (profileForm.address) formData.append('address', profileForm.address);
      if (profileForm.city) formData.append('city', profileForm.city);
      if (logoFile) formData.append('logo', logoFile);

      await adminAPI.updateShopSettings(formData);
      
      // Update auth context user name if changed
      if (setUser && profileForm.name !== user?.name) {
        setUser((prev) => ({ ...prev, name: profileForm.name }));
      }
      
      showToast('Shop settings updated successfully');
      fetchShopData();
      setLogoFile(null);
      setLogoPreview(null);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update shop settings', 'error');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleLogoChange = (e) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      setLogoFile(file);
      const reader = new FileReader();
      reader.onload = (ev) => setLogoPreview(ev.target.result);
      reader.readAsDataURL(file);
    }
  };

  // Password validation
  const validatePw = () => {
    const errs = {};
    if (!pwForm.currentPassword) errs.currentPassword = 'Current password required';
    if (!pwForm.newPassword) errs.newPassword = 'New password required';
    else if (pwForm.newPassword.length < 8) errs.newPassword = 'Minimum 8 characters';
    if (!pwForm.confirmPassword) errs.confirmPassword = 'Confirm your password';
    else if (pwForm.newPassword !== pwForm.confirmPassword) errs.confirmPassword = 'Passwords do not match';
    setPwErrors(errs);
    return !Object.keys(errs).length;
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (!validatePw()) return;
    setPwSaving(true);
    try {
      await api.put('/auth/change-password', {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      showToast('Password changed successfully');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      const msg = err.response?.data?.message;
      if (msg?.toLowerCase().includes('current')) {
        setPwErrors({ currentPassword: 'Current password is incorrect' });
      } else {
        showToast(msg || 'Failed to change password', 'error');
      }
    } finally {
      setPwSaving(false);
    }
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
    <div className="space-y-6 pb-12 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">Profile & Shop Settings</h1>
          <p className="text-sm text-gray-500 mt-0.5">Manage your account and shop information</p>
        </div>
        <button
          onClick={() => fetchShopData()}
          className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-sm font-semibold text-gray-700 shadow-sm transition"
        >
          <HiOutlineRefresh className="w-4 h-4" />
          Refresh
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm font-semibold flex items-center gap-2">
          <HiOutlineExclamationCircle className="w-5 h-5" />
          {error}
        </div>
      )}

      {/* Shop Information Card */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
              <HiOutlineOfficeBuilding className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900">Shop Information</h2>
              <p className="text-xs text-gray-400">Update your shop details and logo</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleProfileUpdate} className="p-6 space-y-5">
          {/* Logo */}
          <div>
            <label className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-2 block">Shop Logo</label>
            <div className="flex items-center gap-4">
              {logoPreview ? (
                <img src={logoPreview} alt="Preview" className="w-16 h-16 rounded-xl object-cover border border-gray-200" />
              ) : shopInfo?.shopLogo ? (
                <img src={shopInfo.shopLogo} alt={shopInfo.shopName} className="w-16 h-16 rounded-xl object-cover border border-gray-200" />
              ) : (
                <div className="w-16 h-16 rounded-xl bg-gray-100 flex items-center justify-center text-gray-400">
                  <HiOutlinePhotograph className="w-6 h-6" />
                </div>
              )}
              <label className="px-4 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-sm font-semibold text-gray-700 cursor-pointer transition">
                <HiOutlinePhotograph className="w-4 h-4 inline mr-2" />
                Change Logo
                <input type="file" accept="image/*" onChange={handleLogoChange} className="hidden" />
              </label>
            </div>
          </div>

          {/* Admin Name - Read only from auth */}
          <div>
            <label className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-1.5 block">Admin Name</label>
            <div className="relative">
              <HiOutlineUser className="absolute left-3 top-3 text-gray-400" />
              <input
                type="text"
                value={profileForm.name}
                disabled
                className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-gray-500 cursor-not-allowed"
              />
            </div>
            <p className="text-xs text-gray-400 mt-1">Contact super admin to change your name</p>
          </div>

          {/* Email - Read only */}
          <div>
            <label className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-1.5 block">Email Address</label>
            <div className="relative">
              <HiOutlineMail className="absolute left-3 top-3 text-gray-400" />
              <input
                type="email"
                value={profileForm.email}
                disabled
                className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-gray-500 cursor-not-allowed"
              />
            </div>
            <p className="text-xs text-gray-400 mt-1">Email cannot be changed</p>
          </div>

          {/* Shop Name */}
          <div>
            <label className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-1.5 block">Shop Name</label>
            <input
              type="text"
              value={profileForm.shopName}
              onChange={(e) => setProfileForm(f => ({ ...f, shopName: e.target.value }))}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-amber-400 focus:outline-none"
              required
            />
          </div>

          {/* Phone & WhatsApp */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-1.5 block">Phone Number</label>
              <div className="relative">
                <HiOutlinePhone className="absolute left-3 top-3 text-gray-400" />
                <input
                  type="tel"
                  value={profileForm.phoneNumber || ''}
                  onChange={(e) => setProfileForm(f => ({ ...f, phoneNumber: e.target.value }))}
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 focus:border-amber-400 focus:outline-none"
                  placeholder="+92 300 1234567"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-1.5 block">WhatsApp Number</label>
              <div className="relative">
                <HiOutlinePhone className="absolute left-3 top-3 text-green-500" />
                <input
                  type="tel"
                  value={profileForm.whatsappNumber || ''}
                  onChange={(e) => setProfileForm(f => ({ ...f, whatsappNumber: e.target.value }))}
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 focus:border-amber-400 focus:outline-none"
                  placeholder="+92 300 1234567"
                />
              </div>
            </div>
          </div>

          {/* Address & City */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-1.5 block">Address</label>
              <div className="relative">
                <HiOutlineLocationMarker className="absolute left-3 top-3 text-gray-400" />
                <input
                  type="text"
                  value={profileForm.address || ''}
                  onChange={(e) => setProfileForm(f => ({ ...f, address: e.target.value }))}
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 focus:border-amber-400 focus:outline-none"
                  placeholder="Shop #12, Gold Market"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-1.5 block">City</label>
              <div className="relative">
                <HiOutlineLocationMarker className="absolute left-3 top-3 text-gray-400" />
                <input
                  type="text"
                  value={profileForm.city || ''}
                  onChange={(e) => setProfileForm(f => ({ ...f, city: e.target.value }))}
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 focus:border-amber-400 focus:outline-none"
                  placeholder="Karachi"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={profileSaving}
            className="flex items-center gap-2 px-6 py-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white font-bold text-sm rounded-xl shadow-sm transition"
          >
            <HiOutlineSave className="w-4 h-4" />
            {profileSaving ? 'Saving...' : 'Save Shop Settings'}
          </button>
        </form>
      </div>

      {/* Change Password Card */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <div className="flex items-center gap-3 pb-3 border-b border-gray-100 mb-4">
          <HiOutlineLockClosed className="w-5 h-5 text-amber-500" />
          <h2 className="text-sm font-black text-gray-900">Change Password</h2>
        </div>

        <form onSubmit={handlePasswordChange} className="space-y-4">
          <div>
            <label className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-1.5 block">Current Password</label>
            <div className="relative">
              <input
                type={showCurrent ? 'text' : 'password'}
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm(f => ({ ...f, currentPassword: e.target.value }))}
                className={`w-full px-4 py-2.5 rounded-xl border ${pwErrors.currentPassword ? 'border-red-400' : 'border-gray-200'} focus:border-amber-400 focus:outline-none pr-10`}
              />
              <button type="button" onClick={() => setShowCurrent(!showCurrent)} className="absolute right-3 top-3 text-gray-400">
                {showCurrent ? <HiOutlineEyeOff className="w-4 h-4" /> : <HiOutlineEye className="w-4 h-4" />}
              </button>
            </div>
            {pwErrors.currentPassword && <p className="text-xs text-red-500 mt-1">{pwErrors.currentPassword}</p>}
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-1.5 block">New Password</label>
            <div className="relative">
              <input
                type={showNew ? 'text' : 'password'}
                value={pwForm.newPassword}
                onChange={(e) => setPwForm(f => ({ ...f, newPassword: e.target.value }))}
                className={`w-full px-4 py-2.5 rounded-xl border ${pwErrors.newPassword ? 'border-red-400' : 'border-gray-200'} focus:border-amber-400 focus:outline-none pr-10`}
              />
              <button type="button" onClick={() => setShowNew(!showNew)} className="absolute right-3 top-3 text-gray-400">
                {showNew ? <HiOutlineEyeOff className="w-4 h-4" /> : <HiOutlineEye className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-xs text-gray-400 mt-1">Minimum 8 characters</p>
            {pwErrors.newPassword && <p className="text-xs text-red-500 mt-1">{pwErrors.newPassword}</p>}
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-1.5 block">Confirm New Password</label>
            <input
              type="password"
              value={pwForm.confirmPassword}
              onChange={(e) => setPwForm(f => ({ ...f, confirmPassword: e.target.value }))}
              className={`w-full px-4 py-2.5 rounded-xl border ${pwErrors.confirmPassword ? 'border-red-400' : 'border-gray-200'} focus:border-amber-400 focus:outline-none`}
            />
            {pwErrors.confirmPassword && <p className="text-xs text-red-500 mt-1">{pwErrors.confirmPassword}</p>}
          </div>

          <button type="submit" disabled={pwSaving}
            className="flex items-center gap-2 px-6 py-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white font-bold text-sm rounded-xl shadow-sm transition">
            <HiOutlineLockClosed className="w-4 h-4" />
            {pwSaving ? 'Changing...' : 'Change Password'}
          </button>
        </form>
      </div>

      <Toast msg={toast.msg} type={toast.type} onClose={() => setToast({ msg: '', type: 'success' })} />
    </div>
  );
}