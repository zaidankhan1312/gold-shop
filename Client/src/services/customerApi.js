// services/customerApi.js
import api from './api';

// ─── Registration (public) ──────────────────────────────────
export const registerCustomer = (data) =>
  api.post('/customer/register', data);

// ─── Shops ─────────────────────────────────────────────────
export const getAllShops     = ()   => api.get('/customer/shops');
export const getShopById    = (id) => api.get(`/customer/shops/${id}`);
export const getShopWhatsApp = (id) => api.get(`/customer/shops/${id}/whatsapp`);

// ─── Orders ────────────────────────────────────────────────
export const placeOrder  = (data)        => api.post('/customer/orders', data);
export const getMyOrders = (params = {}) => api.get('/customer/orders', { params });
export const getOrderById = (id)         => api.get(`/customer/orders/${id}`);

// ─── Profile ───────────────────────────────────────────────
export const getProfile    = ()   => api.get('/customer/profile');
export const updateProfile = (data) => api.put('/customer/profile', data);

// ─── Notifications ─────────────────────────────────────────
export const getNotifications      = ()   => api.get('/customer/notifications');
export const markNotificationRead  = (id) => api.put(`/customer/notifications/${id}/read`);