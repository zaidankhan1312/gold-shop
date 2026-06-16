// services/publicApi.js
import axios from 'axios';

const publicApi = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL || '/api'}/public`,
  timeout: 15000,
});

export const publicAPI = {
  getHomePage:        () => publicApi.get('/'),
  getLivePrices:      () => publicApi.get('/prices'),
  getShopDetail:      (id) => publicApi.get(`/shop/${id}`),
  getPublicLivePrices: () => publicApi.get('/live-prices'),  // ← Add this
};

export default publicApi;