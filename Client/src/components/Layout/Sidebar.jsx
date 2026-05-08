import { NavLink } from 'react-router-dom';
import { 
  FiHome, 
  FiUsers, 
  FiUserPlus, 
  FiDollarSign, 
  FiBarChart2, 
  FiSettings,
  FiActivity,
  FiLogOut
} from 'react-icons/fi';
import authService from '../../services/authService';

const Sidebar = () => {
  const menuItems = [
    { path: '/super-admin/dashboard', name: 'Dashboard', icon: <FiHome size={20} /> },
    { path: '/super-admin/admins', name: 'All Admins', icon: <FiUsers size={20} /> },
    { path: '/super-admin/create-admin', name: 'Create Admin', icon: <FiUserPlus size={20} /> },
    { path: '/super-admin/market-price', name: 'Market Price', icon: <FiDollarSign size={20} /> },
    { path: '/super-admin/currencies', name: 'Currencies', icon: <FiActivity size={20} /> },
    { path: '/super-admin/analytics', name: 'Analytics', icon: <FiBarChart2 size={20} /> },
    { path: '/super-admin/settings', name: 'Settings', icon: <FiSettings size={20} /> },
  ];

  const handleLogout = () => {
    authService.logout();
  };

  return (
    <div className="fixed left-0 top-0 h-full w-64 bg-white shadow-lg z-10">
      <div className="flex items-center justify-center h-16 border-b border-gray-200">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-amber-500 rounded-full flex items-center justify-center">
            <span className="text-white font-bold text-lg">G</span>
          </div>
          <span className="font-bold text-xl text-gray-800">Gold<span className="text-amber-500">Shop</span></span>
        </div>
      </div>

      <nav className="mt-6 px-3">
        <div className="space-y-1">
          {menuItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${
                  isActive 
                    ? 'bg-amber-500 text-white' 
                    : 'text-gray-600 hover:bg-amber-50 hover:text-amber-600'
                }`
              }
            >
              {item.icon}
              <span className="text-sm font-medium">{item.name}</span>
            </NavLink>
          ))}
        </div>
      </nav>

      <div className="absolute bottom-8 left-0 right-0 px-3">
        <button 
          onClick={handleLogout}
          className="flex items-center gap-3 px-4 py-3 w-full rounded-lg text-red-600 hover:bg-red-50 transition-all duration-200"
        >
          <FiLogOut size={20} />
          <span className="text-sm font-medium">Logout</span>
        </button>
      </div>
    </div>
  );
};

export default Sidebar;