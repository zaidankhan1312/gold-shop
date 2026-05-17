import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import ProfileEditModal from './ProfileEditModal';
import { getProfile } from '../../services/customerApi';

const Navbar = () => {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileDropdown, setProfileDropdown] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [profileData, setProfileData] = useState(null);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, []);

  useEffect(() => {
    if (user && user.role === 'customer') {
      getProfile()
        .then(res => setProfileData(res.data.customer))
        .catch(console.error);
    } else {
      setProfileData(null);
    }
  }, [user]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getDashboardPath = () => {
    if (!user) return '/login';
    if (user.role === 'super_admin') return '/super-admin';
    if (user.role === 'admin') return '/admin';
    return '/login';
  };

  const handleProfileUpdate = async (updated) => {
    try {
      const res = await getProfile();
      if (res.data?.customer) {
        setProfileData(res.data.customer);
      } else {
        setProfileData(updated);
      }
    } catch {
      setProfileData(updated);
    }
    setEditModalOpen(false);
  };

  const displayName = profileData?.name || user?.name || user?.email || '';
  const initials = displayName
    .split(' ')
    .map(w => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
          scrolled
            ? 'border-b border-[#c9a84c]/20'
            : 'border-b border-transparent'
        }`}
        style={{
          background: scrolled
            ? 'rgba(8,6,3,0.95)'
            : 'transparent',
          backdropFilter: scrolled ? 'blur(16px)' : 'none',
        }}
      >
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 group">
            <div
              className="w-8 h-8 rounded flex items-center justify-center font-black text-base transition-transform duration-300 group-hover:scale-110"
              style={{
                background: 'linear-gradient(135deg, #c9a84c, #8b6914)',
                color: '#0a0804',
                fontFamily: '"Playfair Display", serif',
              }}
            >
              G
            </div>
            <span
              className="font-black text-lg tracking-tight"
              style={{
                fontFamily: '"Playfair Display", serif',
                background: 'linear-gradient(135deg, #f0d080, #c9a84c)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}
            >
              GOLDCHAIN
            </span>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden sm:flex items-center gap-6">
            <a href="#rates"
              className="text-[#8b7340] hover:text-[#c9a84c] text-sm transition-colors duration-200 tracking-wide">
              Rates
            </a>
            <a href="#shops"
              className="text-[#8b7340] hover:text-[#c9a84c] text-sm transition-colors duration-200 tracking-wide">
              Shops
            </a>

            {/* Customer "My Orders" link - visible only when logged in as customer */}
          {user && (
  <Link
    to="/my-orders"
    className="text-[#8b7340] hover:text-[#c9a84c] text-sm transition-colors duration-200 tracking-wide"
  >
    My Orders
  </Link>
)}

            {user ? (
              <div className="flex items-center gap-3">
                {(user.role === 'super_admin' || user.role === 'admin') && (
                  <Link
                    to={getDashboardPath()}
                    className="px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200"
                    style={{
                      background: 'rgba(201,168,76,0.1)',
                      border: '1px solid rgba(201,168,76,0.3)',
                      color: '#c9a84c',
                    }}
                  >
                    Dashboard
                  </Link>
                )}

                {/* User profile button with dropdown */}
                <div className="relative">
                  <button
                    onClick={() => setProfileDropdown(!profileDropdown)}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm transition-all duration-200"
                    style={{
                      background: 'rgba(201,168,76,0.08)',
                      border: '1px solid rgba(201,168,76,0.2)',
                    }}
                  >
                    <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold"
                      style={{ background: 'linear-gradient(135deg, #c9a84c, #8b6914)', color: '#0a0804' }}>
                      {initials}
                    </div>
                    <span className="text-[#c9a84c] font-medium">{displayName}</span>
                    <svg className="w-3 h-3 text-[#6b6040]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  {/* Dropdown */}
                  {profileDropdown && (
                    <div
                      className="absolute right-0 mt-2 w-64 rounded-xl overflow-hidden z-50"
                      style={{
                        background: 'linear-gradient(145deg, #0e0b06, #080603)',
                        border: '1px solid rgba(201,168,76,0.15)',
                        boxShadow: '0 16px 48px rgba(0,0,0,0.5)',
                      }}
                    >
                      <div className="p-4">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold"
                            style={{ background: 'linear-gradient(135deg, #c9a84c, #8b6914)', color: '#0a0804' }}>
                            {initials}
                          </div>
                          <div>
                            <p className="text-[#c9a84c] font-bold text-sm">{displayName}</p>
                            <p className="text-[#6b6040] text-xs">{user.email}</p>
                          </div>
                        </div>
                        {profileData && (
                          <div className="space-y-1.5 mb-4 text-xs text-[#8b7340]">
                            {profileData.phoneNumber && <p>📞 {profileData.phoneNumber}</p>}
                            {profileData.city && <p>🏙 {profileData.city}</p>}
                            {profileData.address && <p>📍 {profileData.address}</p>}
                          </div>
                        )}
                        {user.role === 'customer' && (
                          <>
                            <Link
                              to="/my-orders"
                              onClick={() => setProfileDropdown(false)}
                              className="w-full py-2 rounded-lg text-xs font-bold transition-all duration-200 hover:opacity-90 block text-center mb-2"
                              style={{ background: 'rgba(201,168,76,0.15)', color: '#c9a84c', border: '1px solid rgba(201,168,76,0.25)' }}>
                              📋 My Orders
                            </Link>
                            <button
                              onClick={() => {
                                setEditModalOpen(true);
                                setProfileDropdown(false);
                              }}
                              className="w-full py-2 rounded-lg text-xs font-bold transition-all duration-200 hover:opacity-90"
                              style={{ background: 'rgba(201,168,76,0.15)', color: '#c9a84c', border: '1px solid rgba(201,168,76,0.25)' }}>
                              ✏️ Edit Profile
                            </button>
                          </>
                        )}
                        <button
                          onClick={handleLogout}
                          className="w-full mt-2 py-2 rounded-lg text-xs font-bold text-[#6b6040] border border-[#6b6040]/30 hover:border-[#c9a84c]/30 hover:text-[#c9a84c] transition-all duration-200"
                        >
                          Logout
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <Link
                  to="/login"
                  className="text-[#8b7340] hover:text-[#c9a84c] text-sm transition-colors duration-200"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200 hover:shadow-lg"
                  style={{
                    background: 'linear-gradient(135deg, #c9a84c, #8b6914)',
                    color: '#0a0804',
                  }}
                >
                  Register
                </Link>
              </div>
            )}
          </nav>

          {/* Mobile menu toggle */}
          <button
            className="sm:hidden text-[#c9a84c] p-1"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Menu"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              {menuOpen
                ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              }
            </svg>
          </button>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div
            className="sm:hidden border-t border-[#c9a84c]/10 px-6 py-4 flex flex-col gap-3"
            style={{ background: 'rgba(8,6,3,0.98)' }}
          >
            <a href="#rates" className="text-[#8b7340] text-sm py-1" onClick={() => setMenuOpen(false)}>Rates</a>
            <a href="#shops" className="text-[#8b7340] text-sm py-1" onClick={() => setMenuOpen(false)}>Shops</a>
            
            {/* Customer My Orders in mobile menu */}
            {user && user.role === 'customer' && (
              <Link to="/my-orders" className="text-[#8b7340] text-sm py-1" onClick={() => setMenuOpen(false)}>
                My Orders
              </Link>
            )}

            {user ? (
              <>
                {(user.role === 'super_admin' || user.role === 'admin') && (
                  <Link to={getDashboardPath()} className="text-[#c9a84c] text-sm py-1" onClick={() => setMenuOpen(false)}>
                    Dashboard
                  </Link>
                )}
                <div className="flex items-center gap-2 py-1">
                  <div className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold"
                    style={{ background: 'linear-gradient(135deg, #c9a84c, #8b6914)', color: '#0a0804' }}>
                    {initials}
                  </div>
                  <span className="text-sm text-[#c9a84c] font-medium">{displayName}</span>
                </div>
                {profileData && user.role === 'customer' && (
                  <div className="text-xs text-[#8b7340] pl-2 space-y-0.5">
                    {profileData.phoneNumber && <p>📞 {profileData.phoneNumber}</p>}
                    {profileData.city && <p>🏙 {profileData.city}</p>}
                  </div>
                )}
                {user.role === 'customer' && (
                  <>
                    <Link to="/my-orders" className="text-[#c9a84c] text-sm py-1" onClick={() => setMenuOpen(false)}>
                      📋 My Orders
                    </Link>
                    <button
                      onClick={() => {
                        setEditModalOpen(true);
                        setMenuOpen(false);
                      }}
                      className="text-[#c9a84c] text-sm py-1 text-left"
                    >
                      ✏️ Edit Profile
                    </button>
                  </>
                )}
                <button onClick={handleLogout} className="text-left text-[#8b7340] text-sm py-1">Logout</button>
              </>
            ) : (
              <>
                <Link to="/login" className="text-[#8b7340] text-sm py-1" onClick={() => setMenuOpen(false)}>Login</Link>
                <Link to="/register" className="text-[#c9a84c] text-sm py-1 font-semibold" onClick={() => setMenuOpen(false)}>Register</Link>
              </>
            )}
          </div>
        )}
      </header>

      {/* Profile Edit Modal */}
      <ProfileEditModal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        onUpdated={handleProfileUpdate}
        initialData={profileData || user}
      />
    </>
  );
};

export default Navbar;