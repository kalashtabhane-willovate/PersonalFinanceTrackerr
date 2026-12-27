import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5180/api';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('obsidian_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && !err.config?.url?.includes('/auth/login')) {
      localStorage.removeItem('obsidian_token');
      localStorage.removeItem('obsidian_user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

export const authApi = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
  changePassword: (data) => api.put('/auth/password', data),
};

export const dashboardApi = {
  get: (month, year) => api.get('/dashboard', { params: { month, year } }),
};

export const transactionsApi = {
  list: (params) => api.get('/transactions', { params }),
  create: (data) => api.post('/transactions', data),
  update: (id, data) => api.put(`/transactions/${id}`, data),
  remove: (id) => api.delete(`/transactions/${id}`),
  exportCsv: (params) => api.get('/transactions/export/csv', { params, responseType: 'blob' }),
};

export const categoriesApi = {
  list: (type) => api.get('/categories', { params: type ? { type } : {} }),
  create: (data) => api.post('/categories', data),
  update: (id, data) => api.put(`/categories/${id}`, data),
  remove: (id) => api.delete(`/categories/${id}`),
};

export const budgetsApi = {
  list: (month, year) => api.get('/budgets', { params: { month, year } }),
  create: (data) => api.post('/budgets', data),
  update: (id, data) => api.put(`/budgets/${id}`, data),
  remove: (id) => api.delete(`/budgets/${id}`),
  copyPrevious: (targetMonth, targetYear) => api.post('/budgets/copy-previous', { targetMonth, targetYear }),
};

export const savingsApi = {
  list: () => api.get('/savingsgoals'),
  create: (data) => api.post('/savingsgoals', data),
  update: (id, data) => api.put(`/savingsgoals/${id}`, data),
  contribute: (id, data) => api.post(`/savingsgoals/${id}/contribute`, data),
  remove: (id) => api.delete(`/savingsgoals/${id}`),
};

export const recurringApi = {
  list: () => api.get('/recurring'),
  create: (data) => api.post('/recurring', data),
  update: (id, data) => api.put(`/recurring/${id}`, data),
  markPaid: (id) => api.post(`/recurring/${id}/mark-paid`),
  remove: (id) => api.delete(`/recurring/${id}`),
};

export const debtsApi = {
  list: () => api.get('/debts'),
  create: (data) => api.post('/debts', data),
  update: (id, data) => api.put(`/debts/${id}`, data),
  payment: (id, data) => api.post(`/debts/${id}/payment`, data),
  remove: (id) => api.delete(`/debts/${id}`),
};

export const netWorthApi = {
  get: () => api.get('/networth'),
  createAccount: (data) => api.post('/networth/accounts', data),
  updateAccount: (id, data) => api.put(`/networth/accounts/${id}`, data),
  removeAccount: (id) => api.delete(`/networth/accounts/${id}`),
  captureSnapshot: () => api.post('/networth/snapshot'),
};

export const analyticsApi = {
  overview: (months = 6) => api.get('/analytics/overview', { params: { months } }),
};

export const reportsApi = {
  summary: (from, to) => api.get('/reports/summary', { params: { from, to } }),
  calendar: (month, year) => api.get('/reports/calendar', { params: { month, year } }),
  insights: () => api.get('/reports/insights'),
  exportCsv: (from, to) => api.get('/reports/export/csv', { params: { from, to }, responseType: 'blob' }),
};

export const demoApi = {
  seed: () => api.post('/demo/seed'),
  clear: () => api.delete('/demo/clear'),
};

export default api;
