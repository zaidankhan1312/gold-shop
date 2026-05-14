// components/HomePage/ProfileEditModal.jsx
import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { updateProfile } from '../../services/customerApi';

export default function ProfileEditModal({ isOpen, onClose, onUpdated }) {
  const { user } = useAuth();
  const [form, setForm] = useState({
    name: '',
    phoneNumber: '',
    whatsappNumber: '',
    address: '',
    city: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user && isOpen) {
      setForm({
        name: user.name || '',
        phoneNumber: user.phoneNumber || '',
        whatsappNumber: user.whatsappNumber || '',
        address: user.address || '',
        city: user.city || '',
      });
    }
  }, [user, isOpen]);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await updateProfile(form);
      onUpdated(res.data?.customer || { ...user, ...form });
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Update failed');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const inputClass = 'w-full px-3 py-2 rounded-lg text-sm text-white placeholder-[#3d3220] outline-none transition-all duration-200 focus:ring-1 focus:ring-[#c9a84c]/50';
  const inputStyle = { background: 'rgba(201,168,76,0.05)', border: '1px solid rgba(201,168,76,0.15)' };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-2xl overflow-hidden" style={{ background: 'linear-gradient(145deg, #0e0b06, #080603)', border: '1px solid rgba(201,168,76,0.15)', boxShadow: '0 24px 64px rgba(0,0,0,0.6)' }}>
        <div className="h-px" style={{ background: 'linear-gradient(to right, transparent, #c9a84c 30%, #c9a84c 70%, transparent)' }} />
        <div className="p-6">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-lg font-bold text-[#c9a84c]" style={{ fontFamily: '"Playfair Display", serif' }}>Edit Profile</h3>
            <button onClick={onClose} className="text-[#6b6040] hover:text-white text-xl leading-none">×</button>
          </div>
          {error && <p className="text-red-400 text-sm mb-3">{error}</p>}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs text-[#6b6040] uppercase tracking-widest">Name</label>
              <input value={form.name} onChange={handleChange('name')} className={inputClass} style={inputStyle} />
            </div>
            <div>
              <label className="text-xs text-[#6b6040] uppercase tracking-widest">Phone</label>
              <input value={form.phoneNumber} onChange={handleChange('phoneNumber')} className={inputClass} style={inputStyle} />
            </div>
            <div>
              <label className="text-xs text-[#6b6040] uppercase tracking-widest">WhatsApp</label>
              <input value={form.whatsappNumber} onChange={handleChange('whatsappNumber')} className={inputClass} style={inputStyle} />
            </div>
            <div>
              <label className="text-xs text-[#6b6040] uppercase tracking-widest">City</label>
              <input value={form.city} onChange={handleChange('city')} placeholder="Enter your city" className={inputClass} style={inputStyle} />
            </div>
            <div>
              <label className="text-xs text-[#6b6040] uppercase tracking-widest">Address</label>
              <input value={form.address} onChange={handleChange('address')} className={inputClass} style={inputStyle} />
            </div>
            <button type="submit" disabled={loading}
              className="w-full py-3 rounded-lg font-semibold text-sm transition-all duration-200 hover:opacity-90 disabled:opacity-50"
              style={{ background: 'linear-gradient(135deg, #c9a84c, #8b6914)', color: '#0a0804' }}>
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}