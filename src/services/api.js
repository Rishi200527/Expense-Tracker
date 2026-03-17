import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

const api = axios.create({
    baseURL: API_URL,
    withCredentials: true
});

// Request interceptor for debugging
api.interceptors.request.use(
    (config) => {
        console.log(`🌐 API Request: ${config.method?.toUpperCase()} ${config.url}`, config.data);
        return config;
    },
    (error) => {
        console.error('❌ Request Error:', error);
        return Promise.reject(error);
    }
);

// Response interceptor for debugging
api.interceptors.response.use(
    (response) => {
        console.log(`✅ API Response: ${response.config.method?.toUpperCase()} ${response.config.url}`, response.data);
        return response;
    },
    (error) => {
        console.error('❌ API Error:', {
            url: error.config?.url,
            method: error.config?.method,
            status: error.response?.status,
            message: error.response?.data?.message || error.message
        });
        return Promise.reject(error);
    }
);

// Auth APIs
export const register = (userData) => api.post('/auth/register', userData);
export const login = (credentials) => api.post('/auth/login', credentials);
export const logout = () => api.post('/auth/logout');
export const getMe = () => api.get('/auth/me');

// Group APIs
export const createGroup = (groupData) => api.post('/groups/create', groupData);
export const getMyGroups = () => api.get('/groups/my');
export const getGroupDetails = (id) => api.get(`/groups/${id}`);
export const addGroupExpense = (id, data) => api.post(`/groups/${id}/expense`, data);
export const addMember = (data) => api.post('/groups/add-member', data);

// Expense APIs
export const getExpenses = (params) => api.get('/expenses', { params });
export const createExpense = (expenseData) => api.post('/expenses/add', expenseData);
export const updateExpense = (id, expenseData) => api.put(`/expenses/${id}`, expenseData);
export const deleteExpense = (id) => api.delete(`/expenses/${id}`);
export const getStatsDaily = (params) => api.get('/expenses/stats/daily', { params });
export const getStatsMonthly = (params) => api.get('/expenses/stats/monthly', { params });
export const getMonthlyStats = (params) => api.get('/expenses/stats/monthly-by-selection', { params });
export const getWeeklyBreakdown = (params) => api.get('/expenses/stats/weekly-breakdown', { params });
export const getWeeklyDetails = (params) => api.get('/expenses/weekly-details', { params });
export const getBalance = () => api.get('/expenses/balance/total');
export const exportExcel = () => api.get('/expenses/export/excel', { responseType: 'blob' });
export const exportPDF = () => api.get('/expenses/export/pdf', { responseType: 'blob' });

export default api;
