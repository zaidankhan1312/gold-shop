import api from './api';

const superAdminService = {
  // Dashboard Analytics
  getAnalytics: async () => {
    const response = await api.get('/super-admin/analytics');
    return response.data;
  },

  // Admin Management
  createAdmin: async (adminData) => {
    const response = await api.post('/super-admin/admins', adminData);
    return response.data;
  },

  getAllAdmins: async () => {
    const response = await api.get('/super-admin/admins');
    return response.data;
  },

  getAdminById: async (id) => {
    const response = await api.get(`/super-admin/admins/${id}`);
    return response.data;
  },

  updateAdmin: async (id, adminData) => {
    const response = await api.put(`/super-admin/admins/${id}`, adminData);
    return response.data;
  },

  deleteAdmin: async (id) => {
    const response = await api.delete(`/super-admin/admins/${id}`);
    return response.data;
  },

  // Price Management
  getAllPrices: async () => {
    const response = await api.get('/super-admin/all-prices');
    return response.data;
  },

  updateGoldPrice: async (difference) => {
    const response = await api.put('/super-admin/gold-price', { difference });
    return response.data;
  },

  updateSilverPrice: async (difference) => {
    const response = await api.put('/super-admin/silver-price', { difference });
    return response.data;
  },

  updateCurrency: async (currency, difference) => {
    const response = await api.put(`/super-admin/currency/${currency}`, { difference });
    return response.data;
  },
};

export default superAdminService;