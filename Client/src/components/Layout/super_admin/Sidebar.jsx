// components/Layout/super_admin/Sidebar.jsx
import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  HiOutlineHome, HiOutlineCurrencyDollar, HiOutlineUsers,
  HiOutlineChartBar, HiOutlineShoppingCart, HiOutlinePhotograph,
  HiOutlineBell, HiOutlineUser,
  HiChevronDoubleLeft, HiChevronDoubleRight,
  HiChevronDown, HiChevronRight,
  HiOutlineCollection, HiOutlineOfficeBuilding,
  HiOutlineViewGrid,
} from 'react-icons/hi';

// ── Nav structure ──────────────────────────────────────────────────────────────
// Items without `children` render as a plain NavLink.
// Items with `children` render as an accordion group.
const navItems = [
  {
    to:    '/super-admin',
    icon:  HiOutlineHome,
    label: 'Dashboard',
    end:   true,
  },
  {
    to:    '/super-admin/prices',
    icon:  HiOutlineCurrencyDollar,
    label: 'Prices',
  },
  {
    to:    '/super-admin/admins',
    icon:  HiOutlineOfficeBuilding,
    label: 'Admins',
  },
  // ── Orders accordion ────────────────────────────────────────────────────────
  {
    icon:  HiOutlineShoppingCart,
    label: 'Orders',
    groupKey: 'orders',
    children: [
      {
        to:    '/super-admin/orders/my-orders',
        icon:  HiOutlineCollection,
        label: 'My Orders',
      },
      {
        to:    '/super-admin/orders/all-orders',
        icon:  HiOutlineViewGrid,
        label: 'All Orders',
      },
    ],
  },
  // ── Customers accordion ─────────────────────────────────────────────────────
  {
    icon:  HiOutlineUsers,
    label: 'Customers',
    groupKey: 'customers',
    children: [
      {
        to:    '/super-admin/customers/my-customers',
        icon:  HiOutlineUser,
        label: 'My Customers',
      },
      {
        to:    '/super-admin/customers/all-customers',
        icon:  HiOutlineViewGrid,
        label: 'All Customers',
      },
    ],
  },
  {
    to:    '/super-admin/analytics',
    icon:  HiOutlineChartBar,
    label: 'Analytics',
  },
  {
    to:    '/super-admin/media',
    icon:  HiOutlinePhotograph,
    label: 'Media',
  },
  {
    to:    '/super-admin/notifications',
    icon:  HiOutlineBell,
    label: 'Notifications',
  },
  {
    to:    '/super-admin/profile',
    icon:  HiOutlineUser,
    label: 'Profile',
  },
];

export default function Sidebar({ collapsed: controlledCollapsed, onCollapsedChange }) {
  const [internalCollapsed, setInternalCollapsed] = useState(false);
  // Track which accordion groups are open
  const [openGroups, setOpenGroups] = useState({});

  const location = useLocation();

  const isControlled = controlledCollapsed !== undefined;
  const collapsed    = isControlled ? controlledCollapsed : internalCollapsed;
  const setCollapsed = isControlled ? onCollapsedChange   : setInternalCollapsed;

  const toggleGroup = (key) => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Check if any child of a group is currently active
  const isGroupActive = (children) =>
    children.some((c) => location.pathname === c.to || location.pathname.startsWith(c.to + '/'));

  // Auto-expand group if a child is active
  const isGroupOpen = (groupKey, children) =>
    openGroups[groupKey] !== undefined
      ? openGroups[groupKey]
      : isGroupActive(children);

  return (
    <aside
      className={`
        bg-[#111111] text-white
        fixed left-0 top-0 z-40
        flex flex-col
        h-screen max-h-screen
        border-r border-white/8
        transition-all duration-300 ease-in-out
        ${collapsed ? 'w-17' : 'w-60'}
      `}
    >
      {/* ── HEADER ────────────────────────────────────────────────── */}
      <div className={`
        shrink-0 h-16 flex items-center gap-2 px-3
        border-b border-white/8 py-8
        ${collapsed ? 'justify-center' : 'justify-between'}
      `}>
        {/* Logo + wordmark */}
        <div className={`flex items-center gap-3 min-w-0 overflow-hidden ${collapsed ? 'w-full justify-center' : ''}`}>
          <div className="w-9 h-9 rounded-xl bg-linear-to-br from-amber-400 to-yellow-600 flex items-center justify-center shrink-0 shadow-lg shadow-amber-900/50">
            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
            </svg>
          </div>
          {!collapsed && (
            <div className="min-w-0 leading-tight">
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
              bg-white/6 hover:bg-white/12
              border border-white/8 hover:border-white/20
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

      {/* ── NAV ───────────────────────────────────────────────────── */}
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

        {navItems.map((item) => {
          // ── Accordion group ────────────────────────────────────────
          if (item.children) {
            const groupActive = isGroupActive(item.children);
            const groupOpen   = isGroupOpen(item.groupKey, item.children);
            const Icon        = item.icon;

            // In collapsed mode: show only the group icon (acts as a visual marker)
            if (collapsed) {
              return (
                <div key={item.groupKey} className="relative">
                  {groupActive && (
                    <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.75 h-6 rounded-r-full bg-amber-400" />
                  )}
                  <div
                    title={item.label}
                    className={`
                      flex justify-center px-0 py-3 rounded-xl
                      transition-all duration-150 select-none cursor-pointer
                      ${groupActive
                        ? 'bg-amber-500/20'
                        : 'hover:bg-white/[0.07]'
                      }
                    `}
                    onClick={() => {
                      // Expand sidebar when clicking an accordion in collapsed mode
                      setCollapsed(false);
                      setOpenGroups((prev) => ({ ...prev, [item.groupKey]: true }));
                    }}
                  >
                    <div className={`
                      w-9 h-9 rounded-xl flex items-center justify-center shrink-0
                      ${groupActive
                        ? 'bg-amber-500/25 shadow shadow-amber-900/40'
                        : 'bg-white/6'
                      }
                    `}>
                      <Icon className={`w-4.5 h-4.5 ${groupActive ? 'text-amber-300' : 'text-white/70'}`} />
                    </div>
                  </div>
                </div>
              );
            }

            // Expanded mode: full accordion
            return (
              <div key={item.groupKey}>
                {/* Accordion header */}
                <button
                  onClick={() => toggleGroup(item.groupKey)}
                  className={`
                    group w-full flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium
                    transition-all duration-150 select-none
                    ${groupActive
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'text-white/55 hover:text-white hover:bg-white/[0.07]'
                    }
                  `}
                >
                  <div className={`
                    w-9 h-9 rounded-xl flex items-center justify-center shrink-0
                    transition-all duration-150
                    ${groupActive
                      ? 'bg-amber-500/25 shadow shadow-amber-900/40'
                      : 'bg-white/6 group-hover:bg-white/10'
                    }
                  `}>
                    <Icon className={`w-4.5 h-4.5 ${groupActive ? 'text-amber-300' : 'text-white/70 group-hover:text-white'}`} />
                  </div>
                  <span className="flex-1 text-left text-[13.5px] leading-none truncate">{item.label}</span>
                  <span className="shrink-0 transition-transform duration-200" style={{ transform: groupOpen ? 'rotate(90deg)' : 'rotate(0deg)' }}>
                    <HiChevronRight className="w-3.5 h-3.5 opacity-60" />
                  </span>
                </button>

                {/* Children */}
                {groupOpen && (
                  <div className="mt-1 ml-3 pl-3 border-l border-white/10 space-y-0.5">
                    {item.children.map((child) => {
                      const ChildIcon = child.icon;
                      return (
                        <NavLink
                          key={child.to}
                          to={child.to}
                          className={({ isActive }) => `
                            group flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[12.5px] font-medium
                            transition-all duration-150 select-none
                            ${isActive
                              ? 'bg-amber-500/15 text-amber-300'
                              : 'text-white/45 hover:text-white hover:bg-white/[0.06]'
                            }
                          `}
                        >
                          {({ isActive }) => (
                            <>
                              <ChildIcon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-amber-300' : 'text-white/50 group-hover:text-white/80'}`} />
                              <span className="truncate">{child.label}</span>
                              {isActive && (
                                <span className="ml-auto shrink-0 w-1.5 h-1.5 rounded-full bg-amber-400" />
                              )}
                            </>
                          )}
                        </NavLink>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          }

          // ── Plain NavLink ──────────────────────────────────────────
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              title={collapsed ? item.label : undefined}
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
                    <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.75 h-6 rounded-r-full bg-amber-400" />
                  )}
                  <div className={`
                    w-9 h-9 rounded-xl flex items-center justify-center shrink-0
                    transition-all duration-150
                    ${isActive
                      ? 'bg-amber-500/25 shadow shadow-amber-900/40'
                      : 'bg-white/6 group-hover:bg-white/10'
                    }
                  `}>
                    <Icon className={`w-4.5 h-4.5 ${isActive ? 'text-amber-300' : 'text-white/70 group-hover:text-white'}`} />
                  </div>
                  {!collapsed && (
                    <span className="flex-1 truncate text-[13.5px] leading-none">{item.label}</span>
                  )}
                  {!collapsed && isActive && (
                    <span className="shrink-0 w-2 h-2 rounded-full bg-amber-400 shadow shadow-amber-400/50" />
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* ── FOOTER ────────────────────────────────────────────────── */}
      <div className={`
        shrink-0 border-t border-white/8 px-3 py-3
        ${collapsed ? 'flex justify-center' : ''}
      `}>
        {collapsed ? (
          <div
            title="Super Admin — System Manager"
            className="w-9 h-9 rounded-xl bg-linear-to-br from-amber-400 to-yellow-600 flex items-center justify-center shadow shadow-amber-900/40"
          >
            <HiOutlineUser className="w-4.5 h-4.5 text-white" />
          </div>
        ) : (
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-white/5 border border-white/8">
            <div className="w-9 h-9 rounded-xl bg-linear-to-br from-amber-400 to-yellow-600 flex items-center justify-center shrink-0 shadow shadow-amber-900/40">
              <HiOutlineUser className="w-4.5 h-4.5 text-white" />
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