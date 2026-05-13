// frontend/src/components/Layout/AdminHeader.jsx
import { useAuth } from '../../contexts/AuthContext';
import { HiOutlineLogout, HiOutlineChevronDown } from 'react-icons/hi';

export default function AdminHeader() {
  const { user, logout } = useAuth();

  const initials = user?.name
    ? user.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
    : 'A';

  return (
    <header className="h-16 bg-white border-b border-gray-100 shadow-sm fixed left-64 right-0 top-0 z-30 flex items-center justify-between px-6">
      <div>
        <p className="text-sm font-black text-gray-900">
          {user?.shopName || 'Your Shop'}
        </p>
        <p className="text-xs text-gray-400">Good to have you back, {user?.name?.split(' ')[0] || 'Admin'}</p>
      </div>

      <div className="flex items-center gap-3">
        <span className="hidden sm:inline text-xs font-bold px-2.5 py-1 bg-amber-50 text-amber-700 border border-amber-200 rounded-full">
          SHOP ADMIN
        </span>

        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-yellow-500 flex items-center justify-center">
            <span className="text-white font-black text-xs">{initials}</span>
          </div>
          <span className="text-sm font-semibold text-gray-700 hidden sm:block">{user?.name}</span>
        </div>

        <button
          onClick={logout}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold text-gray-500 hover:text-red-600 hover:bg-red-50 transition-all"
        >
          <HiOutlineLogout className="w-4 h-4" />
          <span className="hidden sm:block">Logout</span>
        </button>
      </div>
    </header>
  );
}