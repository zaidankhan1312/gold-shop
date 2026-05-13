// frontend/src/components/Layout/AdminHeader.jsx
import { useAuth } from '../../../contexts/AuthContext';
import { HiOutlineLogout } from 'react-icons/hi';

/**
 * AdminHeader
 * 
 * Receives `sidebarWidth` (number, px) from AdminLayout so the fixed
 * header always has the correct left offset regardless of sidebar state.
 */
export default function AdminHeader({ sidebarWidth = 240 }) {
  const { user, logout } = useAuth();

  const initials = user?.name
    ? user.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
    : 'A';

  return (
    <header
      className="fixed top-0 right-0 z-30 h-16 bg-white border-b border-gray-100 shadow-sm flex items-center justify-between px-6 transition-all duration-300"
      style={{ left: sidebarWidth }}
    >
      {/* Left: shop info */}
      <div className="min-w-0">
        <p className="text-[15px] font-black text-gray-900 leading-tight truncate">
          {user?.shopName || 'Your Shop'}
        </p>
        <p className="text-xs text-gray-400 leading-tight mt-0.5">
          Good to have you back,{' '}
          <span className="font-semibold text-gray-500">
            {user?.name?.split(' ')[0] || 'Admin'}
          </span>
        </p>
      </div>

      {/* Right: badge + avatar + logout */}
      <div className="flex items-center gap-3 shrink-0">
        {/* Role badge */}
        <span className="hidden sm:inline text-[11px] font-bold tracking-wider px-3 py-1 bg-amber-50 text-amber-600 border border-amber-200 rounded-full uppercase">
          Shop Admin
        </span>

        {/* Avatar + name */}
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-linear-to-br from-amber-400 to-yellow-500 flex items-center justify-center shadow-md shadow-amber-200">
            <span className="text-white font-black text-xs tracking-wide">{initials}</span>
          </div>
          <span className="text-sm font-semibold text-gray-700 hidden md:block leading-none">
            {user?.name}
          </span>
        </div>

        {/* Divider */}
        <div className="hidden sm:block w-px h-5 bg-gray-200" />

        {/* Logout */}
        <button
          onClick={logout}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all duration-150"
        >
          <HiOutlineLogout className="w-4 h-4" />
          <span className="hidden sm:block">Logout</span>
        </button>
      </div>
    </header>
  );
}