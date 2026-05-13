// frontend/src/components/Layout/AdminSidebar.jsx
import { NavLink } from 'react-router-dom';
import {
  HiOutlineHome,
  HiOutlineUsers,
  HiOutlineChartBar,
  HiOutlineShoppingBag,
  HiOutlinePhotograph,
  HiOutlineBell,
  HiOutlineUser,
  HiOutlineCog,
  HiOutlineCurrencyDollar,
} from 'react-icons/hi';

const navItems = [
  { to: '/admin', end: true, icon: HiOutlineHome, label: 'Dashboard' },
  { to: '/admin/prices', icon: HiOutlineCurrencyDollar, label: 'Prices' },
  { to: '/admin/orders', icon: HiOutlineShoppingBag, label: 'Orders' },
  { to: '/admin/customers', icon: HiOutlineUsers, label: 'Customers' },
  { to: '/admin/pictures', icon: HiOutlinePhotograph, label: 'Pictures' },
  { to: '/admin/analytics', icon: HiOutlineChartBar, label: 'Analytics' },
  { to: '/admin/notifications', icon: HiOutlineBell, label: 'Notifications' },
  { to: '/admin/profile', icon: HiOutlineUser, label: 'Profile' },
];

export default function AdminSidebar() {
  return (
    <aside className="w-64 bg-[#1a1208] text-white fixed left-0 top-0 h-full z-40 flex flex-col border-r border-amber-900/20">
      {/* Logo */}
      <div className="p-6 border-b border-amber-900/20">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-500 flex items-center justify-center">
            <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-white">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-black text-amber-400 tracking-widest uppercase">GoldChain</p>
            <p className="text-[10px] text-amber-700/80 font-medium tracking-wider">Shop Admin</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
        {navItems.map(({ to, end, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 ${
                isActive
                  ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                  : 'text-amber-100/50 hover:text-amber-100/80 hover:bg-white/5'
              }`
            }
          >
            <Icon className="w-4.5 h-4.5 shrink-0" style={{ width: '1.1rem', height: '1.1rem' }} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-amber-900/20">
        <p className="text-[10px] text-amber-900/60 text-center font-medium tracking-wider">GoldChain v1.0</p>
      </div>
    </aside>
  );
}