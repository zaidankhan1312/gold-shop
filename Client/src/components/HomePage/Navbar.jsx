import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { THEMES } from '../../config/themes';
import { getProfile, getUnreadCount } from '../../services/customerApi';

// ─── SVG Icon primitives ────────────────────────────────────────────────────
const Ico = ({ d, children, size = 18 }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="shrink-0"
    aria-hidden="true"
  >
    {children}
  </svg>
);

const IcoRates = (p) => (
  <Ico {...p}>
    <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
    <polyline points="17 6 23 6 23 12" />
  </Ico>
);
const IcoShops = (p) => (
  <Ico {...p}>
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <polyline points="9 22 9 12 15 12 15 22" />
  </Ico>
);
const IcoOrders = (p) => (
  <Ico {...p}>
    <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
    <line x1="3" y1="6" x2="21" y2="6" />
    <path d="M16 10a4 4 0 0 1-8 0" />
  </Ico>
);
const IcoBell = (p) => (
  <Ico {...p}>
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
  </Ico>
);
const IcoUser = (p) => (
  <Ico {...p}>
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </Ico>
);
const IcoDashboard = (p) => (
  <Ico {...p}>
    <rect x="3" y="3" width="7" height="7" />
    <rect x="14" y="3" width="7" height="7" />
    <rect x="14" y="14" width="7" height="7" />
    <rect x="3" y="14" width="7" height="7" />
  </Ico>
);
const IcoPalette = (p) => (
  <Ico {...p}>
    <circle cx="13.5" cy="6.5" r=".5" />
    <circle cx="17.5" cy="10.5" r=".5" />
    <circle cx="8.5" cy="7.5" r=".5" />
    <circle cx="6.5" cy="12.5" r=".5" />
    <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" />
  </Ico>
);
const IcoLogout = (p) => (
  <Ico {...p}>
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <polyline points="16 17 21 12 16 7" />
    <line x1="21" y1="12" x2="9" y2="12" />
  </Ico>
);
const IcoLogin = (p) => (
  <Ico {...p}>
    <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
    <polyline points="10 17 15 12 10 7" />
    <line x1="15" y1="12" x2="3" y2="12" />
  </Ico>
);
const IcoChevron = (p) => (
  <Ico {...p} size={14}>
    <polyline points="6 9 12 15 18 9" />
  </Ico>
);
const IcoCheck = (p) => (
  <Ico {...p} size={14}>
    <polyline points="20 6 9 12 4 10" />
  </Ico>
);
const IcoMenu = (p) => (
  <Ico {...p} size={22}>
    <line x1="4" y1="6" x2="20" y2="6" />
    <line x1="4" y1="12" x2="20" y2="12" />
    <line x1="4" y1="18" x2="20" y2="18" />
  </Ico>
);
const IcoClose = (p) => (
  <Ico {...p} size={20}>
    <path d="M18 6L6 18" />
    <path d="M6 6l12 12" />
  </Ico>
);
const IcoPhone = (p) => (
  <Ico {...p} size={13}>
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.14 13a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3 2.18h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L7.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 21 16.92z" />
  </Ico>
);
const IcoPin = (p) => (
  <Ico {...p} size={13}>
    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
    <circle cx="12" cy="10" r="3" />
  </Ico>
);
const IcoSun = (p) => (
  <Ico {...p} size={12}>
    <circle cx="12" cy="12" r="5" />
    <line x1="12" y1="1" x2="12" y2="3" />
    <line x1="12" y1="21" x2="12" y2="23" />
    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
    <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
    <line x1="1" y1="12" x2="3" y2="12" />
    <line x1="21" y1="12" x2="23" y2="12" />
    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
    <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
  </Ico>
);
const IcoMoon = (p) => (
  <Ico {...p} size={12}>
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
  </Ico>
);
const IcoEdit = (p) => (
  <Ico {...p}>
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
  </Ico>
);

// ─── Notification badge ─────────────────────────────────────────────────────
const Badge = ({ count }) =>
  count > 0 ? (
    <span className="absolute -top-1.5 -right-2.5 min-w-[18px] h-[18px] rounded-full bg-amber-500 text-white text-[10px] font-bold flex items-center justify-center px-1 leading-none">
      {count > 99 ? '99+' : count}
    </span>
  ) : null;

// ─── Theme-aware CSS variable injector ─────────────────────────────────────
const ThemeVars = ({ theme }) => {
  const id = 'gk-theme-vars';
  useEffect(() => {
    let el = document.getElementById(id);
    if (!el) { el = document.createElement('style'); el.id = id; document.head.appendChild(el); }
    el.textContent = `
      :root {
        --gk-primary: ${theme.primary};
        --gk-bg: ${theme.bg};
        --gk-bg-scrolled: ${theme.bgScrolled};
        --gk-card: ${theme.cardBg};
        --gk-muted: ${theme.textMuted};
        --gk-text: ${theme.textPrimary};
        --gk-border: ${theme.border};
        --gk-brand: ${theme.brandText};
        --gk-logo-text: ${theme.logoText};
        --gk-gradient: ${theme.gradient};
      }
    `;
  }, [theme]);
  return null;
};

// ─── Desktop Theme Dropdown ─────────────────────────────────────────────────
const ThemeDropdown = ({ theme, currentTheme, setCurrentTheme, isLightTheme, onClose }) => {
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose(); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [onClose]);

  return (
    <div
      ref={ref}
      className={`absolute right-0 top-[calc(100%+8px)] w-56 rounded-xl z-[100] overflow-hidden
        ${isLightTheme ? 'bg-white shadow-xl shadow-black/15' : 'bg-[#0e0b06] shadow-xl shadow-black/60'}
        border border-[var(--gk-border)]`}
    >
      <div className="p-2 max-h-80 overflow-y-auto">
        {['light', 'dark'].map((type) => (
          <div key={type} className="mb-1">
            <div className="flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-[var(--gk-muted)]">
              {type === 'light' ? <IcoSun /> : <IcoMoon />}
              {type === 'light' ? 'Light' : 'Dark'}
            </div>
            {Object.entries(THEMES)
              .filter(([, t]) => t.type === type)
              .map(([key, t]) => {
                const active = currentTheme === key;
                return (
                  <button
                    key={key}
                    onClick={() => { setCurrentTheme(key); onClose(); }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] transition-all duration-150 text-left
                      ${active ? 'bg-amber-500/10 font-semibold' : 'hover:bg-amber-500/5 font-normal'}
                    `}
                    style={{ color: active ? t.primary : theme.textMuted }}
                  >
                    <span className="w-3.5 h-3.5 rounded-full shrink-0" style={{ background: t.gradient }} />
                    <span className="flex-1">{t.name}</span>
                    {active && <IcoCheck />}
                  </button>
                );
              })}
          </div>
        ))}
      </div>
    </div>
  );
};

// ─── Logout Confirmation Modal ──────────────────────────────────────────────
const LogoutModal = ({ theme, isLightTheme, onConfirm, onCancel }) => {
  const gradientStyle = { background: theme.gradient };
  const logoTextStyle = { color: theme.logoText };

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center px-4"
      style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(6px)' }}
      onClick={onCancel}
    >
      <div
        className="w-full max-w-sm rounded-2xl overflow-hidden"
        style={{
          background: isLightTheme ? theme.bg : '#0e0b06',
          border: `1px solid ${theme.border}`,
          boxShadow: isLightTheme ? '0 20px 60px rgba(0,0,0,0.15)' : '0 20px 60px rgba(0,0,0,0.7)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top accent line */}
        <div className="h-px w-full" style={{ background: `linear-gradient(to right, transparent, ${theme.primary}80, transparent)` }} />

        <div className="p-6">
          {/* Icon */}
          <div className="flex justify-center mb-4">
            <div
              className="w-14 h-14 rounded-full flex items-center justify-center"
              style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)' }}
            >
              <IcoLogout size={24} />
            </div>
          </div>

          {/* Text */}
          <h3
            className="text-center text-lg font-bold mb-1"
            style={{ fontFamily: '"Playfair Display", serif', color: theme.textPrimary }}
          >
            Sign Out
          </h3>
          <p className="text-center text-sm mb-6" style={{ color: theme.textMuted }}>
            Are you sure you want to sign out of GOLDKING?
          </p>

          {/* Actions */}
          <div className="flex gap-3">
            <button
              onClick={onCancel}
              className="flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200"
              style={{
                background: 'transparent',
                border: `1px solid ${theme.border}`,
                color: theme.textMuted,
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = `${theme.primary}50`;
                e.currentTarget.style.color = theme.primary;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = theme.border;
                e.currentTarget.style.color = theme.textMuted;
              }}
            >
              Cancel
            </button>
            <button
              onClick={onConfirm}
              className="flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 flex items-center justify-center gap-2"
              style={{
                background: 'rgba(239,68,68,0.12)',
                border: '1px solid rgba(239,68,68,0.35)',
                color: '#ef4444',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(239,68,68,0.2)';
                e.currentTarget.style.borderColor = 'rgba(239,68,68,0.6)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(239,68,68,0.12)';
                e.currentTarget.style.borderColor = 'rgba(239,68,68,0.35)';
              }}
            >
              <IcoLogout size={15} /> Sign Out
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── Sidebar nav link ───────────────────────────────────────────────────────
const SidebarLink = ({ icon: Icon, label, to, href, isAnchor, onClick, isActive, badge, theme }) => {
  const base = `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-150`;
  const active = `font-semibold`;

  if (isAnchor) {
    return (
      <a
        href={href}
        onClick={onClick}
        className={`${base} ${isActive ? active : ''}`}
        style={{ color: isActive ? theme.primary : theme.textMuted,
                 background: isActive ? `${theme.primary}18` : 'transparent',
                 border: `1px solid ${isActive ? `${theme.primary}40` : 'transparent'}` }}
      >
        <Icon />
        <span className="flex-1">{label}</span>
        {badge > 0 && (
          <span className="min-w-[20px] h-5 rounded-full bg-amber-500 text-white text-[11px] font-bold flex items-center justify-center px-1.5">
            {badge > 99 ? '99+' : badge}
          </span>
        )}
      </a>
    );
  }
  return (
    <Link
      to={to}
      onClick={onClick}
      className={`${base} ${isActive ? active : ''}`}
      style={{ color: isActive ? theme.primary : theme.textMuted,
               background: isActive ? `${theme.primary}18` : 'transparent',
               border: `1px solid ${isActive ? `${theme.primary}40` : 'transparent'}` }}
    >
      <Icon />
      <span className="flex-1">{label}</span>
      {badge > 0 && (
        <span className="min-w-[20px] h-5 rounded-full bg-amber-500 text-white text-[11px] font-bold flex items-center justify-center px-1.5">
          {badge > 99 ? '99+' : badge}
        </span>
      )}
    </Link>
  );
};

// ─── Main Navbar ─────────────────────────────────────────────────────────────
const Navbar = () => {
  const [scrolled, setScrolled]           = useState(false);
  const [sidebarOpen, setSidebarOpen]     = useState(false);
  const [profileData, setProfileData]     = useState(null);
  const [unreadCount, setUnreadCount]     = useState(0);
  const [showThemeMenu, setShowThemeMenu] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const { theme, currentTheme, setCurrentTheme, isLightTheme } = useTheme();
  const { user, logout } = useAuth();
  const navigate  = useNavigate();
  const location  = useLocation();

  // Close sidebar on route change
  useEffect(() => { setSidebarOpen(false); }, [location.pathname]);

  // Scroll detection
  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', h);
    return () => window.removeEventListener('scroll', h);
  }, []);

  // Lock body scroll when sidebar open
  useEffect(() => {
    document.body.style.overflow = sidebarOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [sidebarOpen]);

  // Fetch profile + unread
  useEffect(() => {
    if (user?.role === 'customer') {
      getProfile().then((r) => setProfileData(r.data.customer)).catch(console.error);
      const fetch = async () => {
        try { const r = await getUnreadCount(); setUnreadCount(r.data?.unreadCount || 0); }
        catch { /* silent */ }
      };
      fetch();
      const iv = setInterval(fetch, 30000);
      return () => clearInterval(iv);
    }
  }, [user]);

  const handleLogout = () => { logout(); navigate('/login'); setSidebarOpen(false); setShowLogoutModal(false); };

  const getDashboardPath = () => {
    if (user?.role === 'super_admin') return '/super-admin';
    if (user?.role === 'admin')       return '/admin';
    return '/login';
  };

  const displayName = profileData?.name || user?.name || user?.email || '';
  const initials    = displayName.split(' ').map((w) => w[0]).join('').toUpperCase().slice(0, 2) || 'GK';

  const isActive = (path) => location.pathname === path;

  const desktopNavLink = (active) =>
    `flex items-center gap-1.5 text-sm transition-colors duration-200 whitespace-nowrap px-0.5 ${active ? 'font-semibold' : 'font-normal'}`;

  // CSS-var helper for gradient background
  const gradientStyle = { background: theme.gradient };
  const logoTextStyle = { color: theme.logoText };

  return (
    <>
      <ThemeVars theme={theme} />

      {/* ══ LOGOUT CONFIRMATION MODAL ════════════════════════════════════════ */}
      {showLogoutModal && (
        <LogoutModal
          theme={theme}
          isLightTheme={isLightTheme}
          onConfirm={handleLogout}
          onCancel={() => setShowLogoutModal(false)}
        />
      )}

      {/* ══ HEADER ═══════════════════════════════════════════════════════════ */}
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-500
          ${scrolled ? 'border-b border-[var(--gk-border)]' : 'border-b border-transparent'}`}
        style={{
          background: scrolled
            ? theme.bgScrolled
            : isLightTheme ? theme.bg : 'transparent',
          backdropFilter: scrolled && !isLightTheme ? 'blur(16px)' : 'none',
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">

          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center font-black text-base transition-transform duration-300 group-hover:scale-110"
              style={{ ...gradientStyle, ...logoTextStyle, fontFamily: '"Playfair Display", serif' }}
            >
              G
            </div>
            <span
              className="font-black text-lg tracking-tight"
              style={{ fontFamily: '"Playfair Display", serif', color: theme.brandText }}
            >
              GOLDKING
            </span>
          </Link>

          {/* ── Desktop center nav (hidden on mobile) ─────────────────────── */}
          <nav className="hidden lg:flex items-center gap-6 flex-1 justify-center">
            <a
              href="#rates"
              className={desktopNavLink(false)}
              style={{ color: theme.textMuted }}
              onMouseEnter={(e) => (e.currentTarget.style.color = theme.primary)}
              onMouseLeave={(e) => (e.currentTarget.style.color = theme.textMuted)}
            >
              <IcoRates /> Rates
            </a>

            <a
              href="#shops"
              className={desktopNavLink(false)}
              style={{ color: theme.textMuted }}
              onMouseEnter={(e) => (e.currentTarget.style.color = theme.primary)}
              onMouseLeave={(e) => (e.currentTarget.style.color = theme.textMuted)}
            >
              <IcoShops /> Shops
            </a>

            {/* My Orders – now visible for ALL logged-in users */}
            {user && (
              <Link
                to="/my-orders"
                className={desktopNavLink(isActive('/my-orders'))}
                style={{ color: isActive('/my-orders') ? theme.primary : theme.textMuted }}
                onMouseEnter={(e) => (e.currentTarget.style.color = theme.primary)}
                onMouseLeave={(e) => (e.currentTarget.style.color = isActive('/my-orders') ? theme.primary : theme.textMuted)}
              >
                <IcoOrders /> My Orders
              </Link>
            )}

            {user?.role === 'customer' && (
              <Link
                to="/notifications"
                className={`${desktopNavLink(isActive('/notifications'))} relative`}
                style={{ color: isActive('/notifications') ? theme.primary : theme.textMuted }}
                onMouseEnter={(e) => (e.currentTarget.style.color = theme.primary)}
                onMouseLeave={(e) => (e.currentTarget.style.color = isActive('/notifications') ? theme.primary : theme.textMuted)}
              >
                <IcoBell /> Notifications
                <Badge count={unreadCount} />
              </Link>
            )}
          </nav>

          {/* ── Desktop right actions (hidden on mobile) ───────────────────── */}
          <div className="hidden lg:flex items-center gap-2 shrink-0">
            {user ? (
              <>
                {/* Admin dashboard */}
                {(user.role === 'super_admin' || user.role === 'admin') && (
                  <Link
                    to={getDashboardPath()}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-all duration-200"
                    style={{
                      background: `${theme.primary}18`,
                      border: `1px solid ${theme.primary}4d`,
                      color: theme.primary,
                    }}
                  >
                    <IcoDashboard /> Dashboard
                  </Link>
                )}

                {/* Theme picker */}
                <div className="relative">
                  <button
                    onClick={() => setShowThemeMenu((v) => !v)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm transition-all duration-200"
                    style={{
                      background: `${theme.primary}14`,
                      border: `1px solid ${theme.primary}33`,
                      color: theme.primary,
                    }}
                  >
                    <IcoPalette />
                    <span className="hidden xl:inline">{theme.name}</span>
                    <IcoChevron />
                  </button>
                  {showThemeMenu && (
                    <ThemeDropdown
                      theme={theme}
                      currentTheme={currentTheme}
                      setCurrentTheme={setCurrentTheme}
                      isLightTheme={isLightTheme}
                      onClose={() => setShowThemeMenu(false)}
                    />
                  )}
                </div>

                {/* Profile pill */}
                <Link
                  to="/profile"
                  className="flex items-center gap-2 pl-1.5 pr-3.5 py-1 rounded-full transition-all duration-200 max-w-[200px]"
                  style={{
                    background: `${theme.primary}14`,
                    border: `1px solid ${theme.primary}33`,
                  }}
                >
                  <div
                    className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0"
                    style={gradientStyle}
                  >
                    <span style={logoTextStyle}>{initials}</span>
                  </div>
                  <span className="text-sm font-semibold truncate" style={{ color: theme.primary }}>
                    {displayName}
                  </span>
                </Link>

                {/* Logout */}
                <button
                  onClick={() => setShowLogoutModal(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200"
                  style={{ color: theme.textMuted, border: `1px solid ${theme.border}`, background: 'transparent' }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.color = '#ef4444';
                    e.currentTarget.style.borderColor = '#ef444440';
                    e.currentTarget.style.background = '#ef44440a';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.color = theme.textMuted;
                    e.currentTarget.style.borderColor = theme.border;
                    e.currentTarget.style.background = 'transparent';
                  }}
                >
                  <IcoLogout /> Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors duration-200"
                  style={{ color: theme.textMuted }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = theme.primary)}
                  onMouseLeave={(e) => (e.currentTarget.style.color = theme.textMuted)}
                >
                  <IcoLogin /> Login
                </Link>
                <Link
                  to="/register"
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold"
                  style={{ ...gradientStyle, ...logoTextStyle }}
                >
                  <IcoUser /> Register
                </Link>
              </>
            )}
          </div>

          {/* ── Mobile right controls (bell + burger) ─────────────────────── */}
          <div className="flex lg:hidden items-center gap-2">
            {user?.role === 'customer' && (
              <Link
                to="/notifications"
                className="relative w-10 h-10 flex items-center justify-center rounded-xl transition-all duration-200"
                style={{
                  background: `${theme.primary}14`,
                  border: `1px solid ${theme.primary}33`,
                  color: theme.primary,
                }}
              >
                <IcoBell size={19} />
                <Badge count={unreadCount} />
              </Link>
            )}
            <button
              onClick={() => setSidebarOpen(true)}
              className="w-10 h-10 flex items-center justify-center rounded-xl transition-all duration-200"
              style={{
                background: `${theme.primary}14`,
                border: `1px solid ${theme.primary}33`,
                color: theme.primary,
              }}
              aria-label="Open navigation menu"
            >
              <IcoMenu />
            </button>
          </div>
        </div>
      </header>

      {/* ══ SIDEBAR OVERLAY ══════════════════════════════════════════════════ */}
      <div
        onClick={() => setSidebarOpen(false)}
        className={`fixed inset-0 z-[998] transition-all duration-300
          ${sidebarOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
        style={{ background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)' }}
        aria-hidden="true"
      />

      {/* ══ SIDEBAR PANEL ════════════════════════════════════════════════════ */}
      <aside
        className={`fixed top-0 right-0 bottom-0 z-[999] flex flex-col
          w-[300px] max-w-[85vw]
          border-l border-[var(--gk-border)]
          transition-transform duration-300 ease-[cubic-bezier(0.4,0,0.2,1)]
          overflow-y-auto
          ${sidebarOpen ? 'translate-x-0' : 'translate-x-full'}`}
        style={{ background: isLightTheme ? theme.bg : '#0e0b06' }}
      >
        {/* Sidebar header */}
        <div
          className="flex items-center justify-between px-5 py-4 shrink-0 border-b border-[var(--gk-border)]"
        >
          <Link
            to="/"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center gap-2.5"
          >
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center font-black text-sm shrink-0"
              style={{ ...gradientStyle, ...logoTextStyle, fontFamily: '"Playfair Display", serif' }}
            >
              G
            </div>
            <span
              className="font-black text-base tracking-tight"
              style={{ fontFamily: '"Playfair Display", serif', color: theme.brandText }}
            >
              GOLDKING
            </span>
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="w-9 h-9 flex items-center justify-center rounded-xl transition-all duration-200"
            style={{
              background: `${theme.primary}14`,
              border: `1px solid ${theme.primary}33`,
              color: theme.primary,
            }}
            aria-label="Close menu"
          >
            <IcoClose />
          </button>
        </div>

        {/* User card */}
        {user && (
          <div
            className="mx-4 mt-4 p-4 rounded-2xl shrink-0"
            style={{
              background: `${theme.primary}0f`,
              border: `1px solid ${theme.primary}30`,
            }}
          >
            <div className="flex items-center gap-3">
              <div
                className="w-11 h-11 rounded-full flex items-center justify-center text-base font-bold shrink-0"
                style={gradientStyle}
              >
                <span style={logoTextStyle}>{initials}</span>
              </div>
              <div className="overflow-hidden">
                <p className="font-bold text-sm truncate" style={{ color: theme.primary }}>
                  {displayName}
                </p>
                <p className="text-xs capitalize" style={{ color: theme.textMuted }}>
                  {user.role?.replace('_', ' ')}
                </p>
              </div>
            </div>

            {profileData && user.role === 'customer' && (
              <div
                className="mt-3 pt-3 flex flex-col gap-1.5 border-t border-[var(--gk-border)]"
              >
                {profileData.phoneNumber && (
                  <span className="flex items-center gap-2 text-xs" style={{ color: theme.textMuted }}>
                    <IcoPhone /> {profileData.phoneNumber}
                  </span>
                )}
                {profileData.city && (
                  <span className="flex items-center gap-2 text-xs" style={{ color: theme.textMuted }}>
                    <IcoPin /> {profileData.city}
                  </span>
                )}
              </div>
            )}
          </div>
        )}

        {/* Nav links */}
        <nav className="flex-1 flex flex-col gap-1 px-4 py-4">
          <SidebarLink icon={IcoRates}   label="Rates"  href="#rates"  isAnchor isActive={false} onClick={() => setSidebarOpen(false)} theme={theme} />
          <SidebarLink icon={IcoShops}   label="Shops"  href="#shops"  isAnchor isActive={false} onClick={() => setSidebarOpen(false)} theme={theme} />

          {/* My Orders – now for any logged‑in user */}
          {user && (
            <SidebarLink icon={IcoOrders} label="My Orders" to="/my-orders" isActive={isActive('/my-orders')} onClick={() => setSidebarOpen(false)} theme={theme} />
          )}

          {user?.role === 'customer' && (
            <>
              <SidebarLink icon={IcoBell}   label="Notifications"  to="/notifications"  isActive={isActive('/notifications')}  onClick={() => setSidebarOpen(false)} theme={theme} badge={unreadCount} />
              <SidebarLink icon={IcoEdit}   label="Edit Profile"   to="/profile"        isActive={isActive('/profile')}        onClick={() => setSidebarOpen(false)} theme={theme} />
            </>
          )}

          {(user?.role === 'super_admin' || user?.role === 'admin') && (
            <SidebarLink icon={IcoDashboard} label="Dashboard" to={getDashboardPath()} isActive={location.pathname.startsWith('/admin') || location.pathname.startsWith('/super')} onClick={() => setSidebarOpen(false)} theme={theme} />
          )}

          {/* Theme selector section */}
          <div className="mt-5">
            <p
              className="flex items-center gap-1.5 px-2 mb-2 text-[10px] font-bold uppercase tracking-widest"
              style={{ color: theme.textMuted }}
            >
              <IcoPalette size={12} /> Theme
            </p>
            <div className="flex flex-wrap gap-1.5 px-1">
              {Object.entries(THEMES).map(([key, t]) => {
                const active = currentTheme === key;
                return (
                  <button
                    key={key}
                    onClick={() => setCurrentTheme(key)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs transition-all duration-150
                      ${active ? 'font-semibold' : 'font-normal'}`}
                    style={{
                      color: active ? t.primary : theme.textMuted,
                      border: `1px solid ${active ? t.primary : theme.border}`,
                      background: active ? `${t.primary}18` : 'transparent',
                    }}
                  >
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ background: t.gradient }} />
                    {t.name}
                  </button>
                );
              })}
            </div>
          </div>
        </nav>

        {/* Bottom actions */}
        <div className="px-4 pb-6 pt-2 shrink-0 border-t border-[var(--gk-border)]">
          {user ? (
            <button
              onClick={() => { setSidebarOpen(false); setShowLogoutModal(true); }}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-medium transition-all duration-200 mt-4"
              style={{ color: theme.textMuted, border: `1px solid ${theme.border}`, background: 'transparent' }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = '#ef4444';
                e.currentTarget.style.borderColor = '#ef444440';
                e.currentTarget.style.background = '#ef44440a';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = theme.textMuted;
                e.currentTarget.style.borderColor = theme.border;
                e.currentTarget.style.background = 'transparent';
              }}
            >
              <IcoLogout /> Logout
            </button>
          ) : (
            <div className="flex flex-col gap-2 mt-4">
              <Link
                to="/login"
                onClick={() => setSidebarOpen(false)}
                className="flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-medium transition-all duration-200"
                style={{ color: theme.textMuted, border: `1px solid ${theme.border}` }}
              >
                <IcoLogin /> Login
              </Link>
              <Link
                to="/register"
                onClick={() => setSidebarOpen(false)}
                className="flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold"
                style={{ ...gradientStyle, ...logoTextStyle }}
              >
                <IcoUser /> Register
              </Link>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};

export default Navbar;