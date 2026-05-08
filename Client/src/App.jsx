import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import SuperAdminLayout from './components/Layout/SuperAdminLayout';
import Dashboard from './pages/superadmin/Dashboard';
import AdminsList from './pages/superadmin/AdminsList';
import CreateAdmin from './pages/superadmin/CreateAdmin';
import MarketPrice from './pages/superadmin/MarketPrice';
import Currencies from './pages/superadmin/Currencies';
import Analytics from './pages/superadmin/Analytics';
import Login from './pages/Login';
import Register from './pages/Register';
import authService from './services/authService';

// Protected Route Component
const ProtectedRoute = ({ children, allowedRoles }) => {
  const isAuthenticated = authService.isAuthenticated();
  const userRole = authService.getUserRole();
  
  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }
  
  if (allowedRoles && !allowedRoles.includes(userRole)) {
    return <Navigate to="/login" />;
  }
  
  return children;
};

function App() {
  return (
    <Router>
      <Toaster position="top-right" />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        
        <Route path="/super-admin" element={
          <ProtectedRoute allowedRoles={['super_admin']}>
            <SuperAdminLayout />
          </ProtectedRoute>
        }>
          <Route index element={<Navigate to="dashboard" />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="admins" element={<AdminsList />} />
          <Route path="create-admin" element={<CreateAdmin />} />
          <Route path="market-price" element={<MarketPrice />} />
          <Route path="currencies" element={<Currencies />} />
          <Route path="analytics" element={<Analytics />} />
        </Route>
        
        <Route path="/" element={<Navigate to="/login" />} />
      </Routes>
    </Router>
  );
}

export default App;