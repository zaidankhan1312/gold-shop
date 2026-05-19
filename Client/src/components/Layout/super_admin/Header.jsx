// components/Layout/super_admin/Header.jsx
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import { HiOutlineLogout, HiOutlineHome } from 'react-icons/hi';

export default function Header({ sidebarWidth = 240 }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const initials = user?.name
    ? user.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
    : 'SA';

  return (
    <header
      className="fixed top-0 right-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-gray-100 flex items-center justify-between px-6 transition-all duration-300"
      style={{
        left: sidebarWidth,
        boxShadow: '0 1px 0 0 #f3f4f6, 0 2px 8px 0 rgba(0,0,0,0.04)',
      }}
    >
      {/* ── LEFT: Back to Home button ─────────────────────────── */}
      <button
        onClick={() => navigate('/')}
        className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold text-gray-600 hover:text-amber-600 hover:bg-amber-50 transition-all duration-200"
      >
        <HiOutlineHome className="w-4 h-4" />
        <span className="hidden sm:inline">Back to Home</span>
      </button>

      {/* ── RIGHT: Controls ────────────────────────────────────── */}
      <div className="flex items-center gap-2.5 shrink-0">

        {/* Role badge */}
        <span className="hidden sm:inline-flex items-center gap-1.5 text-[10.5px] font-bold tracking-widest px-3 py-1.5 rounded-full uppercase
          bg-linear-to-r from-amber-50 to-yellow-50 text-amber-700 border border-amber-200/80
          shadow-sm shadow-amber-100">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shadow shadow-amber-300 shrink-0" />
          {user?.role?.replace('_', ' ') || 'Super Admin'}
        </span>

        {/* Divider */}
        <div className="hidden sm:block w-px h-6 bg-gray-100 mx-1" />

        {/* Avatar block */}
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <div className="w-9 h-9 rounded-xl bg-linear-to-br from-amber-400 to-yellow-500 flex items-center justify-center shadow-md shadow-amber-200/60">
              <span className="text-white font-black text-xs tracking-wider">{initials}</span>
            </div>
            {/* Online dot */}
            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-white shadow-sm" />
          </div>
        </div>

        {/* Divider */}
        <div className="hidden sm:block w-px h-6 bg-gray-100 mx-1" />

        {/* Logout */}
        <button
          onClick={logout}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-[13px] font-semibold text-gray-400
            hover:text-red-500 hover:bg-red-50 border border-transparent hover:border-red-100
            transition-all duration-150"
        >
          <HiOutlineLogout className="w-4 h-4" />
          <span className="hidden sm:block">Logout</span>
        </button>
      </div>
    </header>
  );
}