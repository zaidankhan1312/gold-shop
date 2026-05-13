// components/Layout/super_admin/Sidebar.jsx
import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  HiOutlineHome, HiOutlineCurrencyDollar, HiOutlineUsers,
  HiOutlineChartBar, HiOutlineShoppingCart, HiOutlinePhotograph,
  HiOutlineBell, HiOutlineUser,
  HiChevronDoubleLeft, HiChevronDoubleRight,
} from 'react-icons/hi';

const navItems = [
  { to: '/super-admin',               icon: HiOutlineHome,            label: 'Dashboard',     end: true },
  { to: '/super-admin/prices',        icon: HiOutlineCurrencyDollar,  label: 'Prices'               },
  { to: '/super-admin/admins',        icon: HiOutlineUsers,           label: 'Admins'               },
  { to: '/super-admin/orders',        icon: HiOutlineShoppingCart,    label: 'Orders'               },
  { to: '/super-admin/customers',     icon: HiOutlineUsers,           label: 'Customers'            },
  { to: '/super-admin/analytics',     icon: HiOutlineChartBar,        label: 'Analytics'            },
  { to: '/super-admin/media',         icon: HiOutlinePhotograph,      label: 'Media'                },
  { to: '/super-admin/notifications', icon: HiOutlineBell,            label: 'Notifications'        },
  { to: '/super-admin/profile',       icon: HiOutlineUser,            label: 'Profile'              },
];

export default function Sidebar({ collapsed: controlledCollapsed, onCollapsedChange }) {
  const [internalCollapsed, setInternalCollapsed] = useState(false);

  const isControlled = controlledCollapsed !== undefined;
  const collapsed    = isControlled ? controlledCollapsed : internalCollapsed;
  const setCollapsed = isControlled ? onCollapsedChange   : setInternalCollapsed;

  return (
    <aside
      className={`
        bg-[#111111] text-white
        fixed left-0 top-0 z-40
        flex flex-col
        h-screen max-h-screen
        border-r border-white/8
        transition-all duration-300 ease-in-out
        ${collapsed ? 'w-[68px]' : 'w-60'}
      `}
    >

      {/* ── HEADER ────────────────────────────────────────────────── */}
      <div className={`
        shrink-0 h-16 flex items-center gap-2 px-3
        border-b border-white/[0.08] py-8
        ${collapsed ? 'justify-center' : 'justify-between'}
      `}>

        {/* Logo + wordmark */}
        <div className={`flex items-center gap-3 min-w-0 overflow-hidden ${collapsed ? 'w-full justify-center' : ''}`}>
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-yellow-600 flex items-center justify-center shrink-0 shadow-lg shadow-amber-900/50">
            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
            </svg>
          </div>
          {!collapsed && (
            <div className="min-w-0 leading-tight ">
              <p className="text-[16px] font-bold text-white tracking-wide truncate">Islam Jewellers</p>
              <p className="text-[10px] text-amber-400/80 font-semibold tracking-widest uppercase truncate">Super Admin</p>
            </div>
          )}
        </div>

        {/* Collapse button (expanded) */}
        {!collapsed && (
          <button
            onClick={() => setCollapsed(true)}
            title="Collapse sidebar"
            className="
              shrink-0 w-8 h-8 flex items-center justify-center rounded-lg
              text-white/60 hover:text-white
              bg-white/[0.06] hover:bg-white/[0.12]
              border border-white/[0.08] hover:border-white/20
              transition-all duration-150
            "
          >
            <HiChevronDoubleLeft className="w-4 h-4" />
          </button>
        )}

        {/* Expand button (collapsed) */}
        {collapsed && (
          <button
            onClick={() => setCollapsed(false)}
            title="Expand sidebar"
            className="
              absolute -right-4 top-5
              w-8 h-8 rounded-full
              bg-[#1e1e1e] border-2 border-amber-500/60
              flex items-center justify-center
              text-amber-400 hover:text-amber-300 hover:border-amber-400
              transition-all duration-150 shadow-lg shadow-black/40
              z-10
            "
          >
            <HiChevronDoubleRight className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* ── NAV: scrollable ───────────────────────────────────────── */}
      <nav className="
        flex-1 min-h-0
        overflow-y-auto overflow-x-hidden
        scrollbar-none
        px-3 py-4
        space-y-1
      ">
        {!collapsed && (
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/25 px-2 mb-3">
            Menu
          </p>
        )}

        {navItems.map(({ to, icon: Icon, label, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            title={collapsed ? label : undefined}
            className={({ isActive }) => `
              group relative flex items-center rounded-xl font-medium
              transition-all duration-150 select-none
              ${collapsed ? 'justify-center px-0 py-3' : 'gap-3 px-3 py-2.5'}
              ${isActive
                ? 'bg-amber-500/20 text-amber-300'
                : 'text-white/55 hover:text-white hover:bg-white/[0.07]'
              }
            `}
          >
            {({ isActive }) => (
              <>
                {collapsed && isActive && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-6 rounded-r-full bg-amber-400" />
                )}

                <div className={`
                  w-9 h-9 rounded-xl flex items-center justify-center shrink-0
                  transition-all duration-150
                  ${isActive
                    ? 'bg-amber-500/25 shadow shadow-amber-900/40'
                    : 'bg-white/[0.06] group-hover:bg-white/[0.10]'
                  }
                `}>
                  <Icon className={`w-[18px] h-[18px] ${isActive ? 'text-amber-300' : 'text-white/70 group-hover:text-white'}`} />
                </div>

                {!collapsed && (
                  <span className="flex-1 truncate text-[13.5px] leading-none">{label}</span>
                )}

                {!collapsed && isActive && (
                  <span className="shrink-0 w-2 h-2 rounded-full bg-amber-400 shadow shadow-amber-400/50" />
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* ── FOOTER ────────────────────────────────────────────────── */}
      <div className={`
        shrink-0 border-t border-white/[0.08] px-3 py-3
        ${collapsed ? 'flex justify-center' : ''}
      `}>
        {collapsed ? (
          <div
            title="Super Admin — System Manager"
            className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-yellow-600 flex items-center justify-center shadow shadow-amber-900/40"
          >
            <HiOutlineUser className="w-[18px] h-[18px] text-white" />
          </div>
        ) : (
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-white/[0.05] border border-white/[0.08]">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-yellow-600 flex items-center justify-center shrink-0 shadow shadow-amber-900/40">
              <HiOutlineUser className="w-[18px] h-[18px] text-white" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-white/80 truncate leading-tight">Super Admin</p>
              <p className="text-[11px] text-white/35 truncate leading-tight mt-0.5">System Manager</p>
            </div>
            <span className="shrink-0 w-2 h-2 rounded-full bg-emerald-400 shadow shadow-emerald-400/60" />
          </div>
        )}
      </div>

    </aside>
  );
}