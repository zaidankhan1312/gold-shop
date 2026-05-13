import { NavLink } from 'react-router-dom';
import { HiOutlineHome, HiOutlineCurrencyDollar, HiOutlineUsers, HiOutlineChartBar, HiOutlineShoppingCart, HiOutlinePhotograph, HiOutlineBell, HiOutlineUser } from 'react-icons/hi';

const navItems = [
  { to: '/super-admin', icon: HiOutlineHome, label: 'Dashboard' },
  { to: '/super-admin/prices', icon: HiOutlineCurrencyDollar, label: 'Prices' },
  { to: '/super-admin/admins', icon: HiOutlineUsers, label: 'Admins' },
  { to: '/super-admin/analytics', icon: HiOutlineChartBar, label: 'Analytics' },
  { to: '/super-admin/orders', icon: HiOutlineShoppingCart, label: 'Orders' },
  { to: '/super-admin/customers', icon: HiOutlineUsers, label: 'Customers' },
  { to: '/super-admin/media', icon: HiOutlinePhotograph, label: 'Media' },
  { to: '/super-admin/notifications', icon: HiOutlineBell, label: 'Notifications' },
  { to: '/super-admin/profile', icon: HiOutlineUser, label: 'Profile' },
];

export default function Sidebar() {
  return (
    <aside className="bg-luxury-dark text-white w-64 min-h-screen fixed left-0 top-0 z-40 flex flex-col">
      <div className="p-6 border-b border-luxury-soft">
        <h1 className="text-2xl font-bold text-gold-400 tracking-wider">GoldChain</h1>
        <p className="text-sm text-gray-400">Super Admin</p>
      </div>
      <nav className="flex-1 p-4 space-y-1">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center px-4 py-3 rounded-xl transition-all duration-200 ${
                isActive
                  ? 'bg-gold-500/20 text-gold-400 shadow-md'
                  : 'text-gray-300 hover:bg-white/5 hover:text-white'
              }`
            }
          >
            <Icon className="w-5 h-5 mr-3" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}