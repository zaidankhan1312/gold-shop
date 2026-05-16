// frontend/src/components/Layout/super_admin/Layout.jsx
import { useState } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import Sidebar from './Sidebar';
import Header  from './Header';

export default function Layout() {
  const { user, loading } = useAuth();
  const [collapsed, setCollapsed] = useState(false);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#0c0c0c]">
        <div className="relative w-12 h-12">
          <div className="absolute inset-0 rounded-full border-2 border-amber-900/30" />
          <div className="absolute inset-0 rounded-full border-2 border-t-amber-400 animate-spin" />
        </div>
      </div>
    );
  }

  if (!user || user.role !== 'super_admin') {
    if (user?.role === 'admin')    return <Navigate to="/admin"    replace />;
    if (user?.role === 'customer') return <Navigate to="/customer" replace />;
    return <Navigate to="/login" replace />;
  }

  const sidebarW = collapsed ? 68 : 240;

  return (
    <div className="min-h-screen bg-[#f2f1ed] flex">
      <Sidebar collapsed={collapsed} onCollapsedChange={setCollapsed} />

      <div
        className="flex-1 flex flex-col min-h-screen transition-all duration-300 min-w-0"
        style={{ marginLeft: sidebarW }}
      >
        <Header sidebarWidth={sidebarW} />

        <main className="flex-1 mt-16 p-6 overflow-auto min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}