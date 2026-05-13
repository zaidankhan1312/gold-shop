// frontend/src/components/Layout/AdminLayout.jsx
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import AdminSidebar from './AdminSidebar';
import AdminHeader from './AdminHeader';

export default function AdminLayout() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#0f0f0f]">
        <div className="relative w-12 h-12">
          <div className="absolute inset-0 rounded-full border-2 border-amber-900/40" />
          <div className="absolute inset-0 rounded-full border-2 border-t-amber-400 animate-spin" />
        </div>
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    if (user?.role === 'super_admin') return <Navigate to="/super-admin" replace />;
    if (user?.role === 'customer') return <Navigate to="/customer" replace />;
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen bg-[#f8f7f4] flex">
      <AdminSidebar />
      <div className="flex-1 ml-64 flex flex-col min-h-screen">
        <AdminHeader />
        <main className="flex-1 mt-16 p-6 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}