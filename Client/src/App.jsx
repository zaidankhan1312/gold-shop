import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./components/Layout/Layout";
import Login from "./pages/auth/Login";
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword  from './pages/auth/ResetPassword';
import Dashboard from "./pages/Super_Admin_Dashboard/Dashboard";
import PriceManagement from "./pages/Super_Admin_Dashboard/PriceManagement";
import AdminManagement from "./pages/Super_Admin_Dashboard/AdminManagement";
import Analytics from "./pages/Super_Admin_Dashboard/Analytics";
import Orders from "./pages/Super_Admin_Dashboard/Orders";
import Customers from "./pages/Super_Admin_Dashboard/Customers";
import Media from "./pages/Super_Admin_Dashboard/Media";
import Notifications from "./pages/Super_Admin_Dashboard/Notifications";
import NotFound from "./pages/NotFound";
import Profile from "./pages/Super_Admin_Dashboard/Profile";

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />

          <Route element={<ProtectedRoute requiredRole="super_admin" />}>
            <Route element={<Layout />}>
              <Route index element={<Dashboard />} />
              <Route path="prices" element={<PriceManagement />} />
              <Route path="admins" element={<AdminManagement />} />
              <Route path="analytics" element={<Analytics />} />
              <Route path="orders" element={<Orders />} />
              <Route path="customers" element={<Customers />} />
              <Route path="media" element={<Media />} />
              <Route path="notifications" element={<Notifications />} />
              <Route path="profile" element={<Profile />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;
