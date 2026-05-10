import { useAuth } from '../../contexts/AuthContext';
import { HiOutlineLogout } from 'react-icons/hi';
import Button from '../ui/Button';

export default function Header() {
  const { user, logout } = useAuth();

  return (
    <header className="h-16 bg-white shadow-sm border-b border-gray-200 flex items-center justify-between px-6 fixed left-64 right-0 top-0 z-30">
      <div>
        <h2 className="text-xl font-semibold text-luxury-dark">
          Welcome, {user?.name || 'Admin'}
        </h2>
        <p className="text-sm text-gray-500">{user?.email}</p>
      </div>
      <div className="flex items-center gap-4">
        <span className="text-sm px-3 py-1 bg-gold-100 text-gold-700 rounded-full font-medium">
          {user?.role?.replace('_', ' ').toUpperCase()}
        </span>
        <Button variant="ghost" onClick={logout} className="flex items-center gap-1 text-gray-600 hover:text-red-500">
          <HiOutlineLogout className="w-5 h-5" />
          Logout
        </Button>
      </div>
    </header>
  );
}