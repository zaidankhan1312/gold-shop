// frontend/src/App.jsx
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout/Layout';
import AdminLayout from './components/Layout/AdminLayout';
import Login from './pages/auth/Login';
import NotFound from './pages/NotFound';

// Super Admin Pages
import SuperDashboard from './pages/Super_Admin_Dashboard/Dashboard';
import PriceManagement from './pages/Super_Admin_Dashboard/PriceManagement';
import AdminManagement from './pages/Super_Admin_Dashboard/AdminManagement';
import SuperAnalytics from './pages/Super_Admin_Dashboard/Analytics';
import SuperOrders from './pages/Super_Admin_Dashboard/Orders';
import SuperCustomers from './pages/Super_Admin_Dashboard/Customers';
import SuperMedia from './pages/Super_Admin_Dashboard/Media';
import SuperNotifications from './pages/Super_Admin_Dashboard/Notifications';
import SuperProfile from './pages/Super_Admin_Dashboard/Profile';

// Admin Pages
import AdminDashboard from './pages/Admin_Dashboard/Dashboard';
import AdminOrders from './pages/Admin_Dashboard/Orders';
import AdminCustomers from './pages/Admin_Dashboard/Customers';
import AdminPictures from './pages/Admin_Dashboard/Pictures';
import AdminAnalytics from './pages/Admin_Dashboard/Analytics';
import AdminNotifications from './pages/Admin_Dashboard/Notifications';
import AdminProfile from './pages/Admin_Dashboard/Profile';
import AdminPrices from './pages/Admin_Dashboard/Prices';

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          
          {/* Super Admin Routes */}
          <Route element={<ProtectedRoute requiredRole="super_admin" />}>
            <Route element={<Layout />}>
              <Route path="/super-admin" element={<SuperDashboard />} />
              <Route path="/super-admin/prices" element={<PriceManagement />} />
              <Route path="/super-admin/admins" element={<AdminManagement />} />
              <Route path="/super-admin/analytics" element={<SuperAnalytics />} />
              <Route path="/super-admin/orders" element={<SuperOrders />} />
              <Route path="/super-admin/customers" element={<SuperCustomers />} />
              <Route path="/super-admin/media" element={<SuperMedia />} />
              <Route path="/super-admin/notifications" element={<SuperNotifications />} />
              <Route path="/super-admin/profile" element={<SuperProfile />} />
            </Route>
          </Route>

          {/* Admin Routes */}
          <Route element={<ProtectedRoute requiredRole="admin" />}>
            <Route element={<AdminLayout />}>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/prices" element={<AdminPrices/>} />
              <Route path="/admin/orders" element={<AdminOrders />} />
              <Route path="/admin/customers" element={<AdminCustomers />} />
              <Route path="/admin/pictures" element={<AdminPictures />} />
              <Route path="/admin/analytics" element={<AdminAnalytics />} />
              <Route path="/admin/notifications" element={<AdminNotifications />} />
              <Route path="/admin/profile" element={<AdminProfile />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;