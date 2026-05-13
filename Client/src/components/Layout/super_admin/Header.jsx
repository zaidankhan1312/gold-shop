// components/Layout/super_admin/Header.jsx
import { useAuth } from '../../../contexts/AuthContext';
import { HiOutlineLogout, HiOutlineMail } from 'react-icons/hi';

export default function Header({ sidebarWidth = 240 }) {
  const { user, logout } = useAuth();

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
      {/* ── LEFT: Greeting + email ─────────────────────────────── */}
      <div className="min-w-0 flex flex-col justify-center gap-0.5">
        <div className="flex items-baseline gap-1.5">
          <span className="text-[12.5px] font-medium text-gray-400 shrink-0">Welcome,</span>
          <span
            className="text-[15px] font-black truncate"
            style={{
              background: 'linear-gradient(90deg, #92400e 0%, #d97706 55%, #f59e0b 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            {user?.name || 'Admin'}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <HiOutlineMail className="w-3 h-3 text-gray-300 shrink-0" />
          <p className="text-[11px] text-gray-400 truncate leading-none">{user?.email}</p>
        </div>
      </div>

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