import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Only redirect if we're not already on the login page
      if (!window.location.pathname.includes('/login')) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth API calls
export const authAPI = {
  register: (userData) => api.post('/auth/register', userData),
  login: (credentials) => api.post('/auth/login', credentials),
  getProfile: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/me', data),
  changePassword: (data) => api.put('/auth/change-password', data),
};

// Subscription API calls
export const subscriptionAPI = {
  getStatus: () => api.get('/subscriptions/status'),
  getPlans: () => api.get('/subscriptions/plans'),
  startTrial: () => api.post('/subscriptions/trial'),
  createOrder: (planType) => api.post('/subscriptions/create-order', { planType }),
  verifyPayment: (paymentData) => api.post('/subscriptions/verify-payment', paymentData),
  cancel: () => api.post('/subscriptions/cancel'),
  getPaymentHistory: () => api.get('/subscriptions/payment-history'),
};

// Lead API calls
export const leadAPI = {
  getLeads: (params) => api.get('/leads', { params }),
  getLead: (id) => api.get(`/leads/${id}`),
  createLead: (data) => api.post('/leads', data),
  updateLead: (id, data) => api.put(`/leads/${id}`, data),
  deleteLead: (id) => api.delete(`/leads/${id}`),
  getStats: () => api.get('/leads/stats/overview'),
};

// Message API calls
export const messageAPI = {
  getInbox: (params) => api.get('/messages/inbox', { params }),
  getLeadMessages: (leadId, params) => api.get(`/messages/lead/${leadId}`, { params }),
  sendMessage: (data) => api.post('/messages/send', data),
  markAsRead: (messageIds) => api.patch('/messages/mark-read', { messageIds }),
  searchMessages: (params) => api.get('/messages/search', { params }),
  getStats: (params) => api.get('/messages/stats', { params }),
};

// Auto-reply API calls
export const autoReplyAPI = {
  getAutoReplies: () => api.get('/auto-replies'),
  createAutoReply: (data) => api.post('/auto-replies', data),
  updateAutoReply: (id, data) => api.put(`/auto-replies/${id}`, data),
  deleteAutoReply: (id) => api.delete(`/auto-replies/${id}`),
  toggleAutoReply: (id) => api.patch(`/auto-replies/${id}/toggle`),
};

// User API calls
export const userAPI = {
  getAgents: () => api.get('/users/my/agents'),
  createAgent: (data) => api.post('/users/agents', data),
  updateAgent: (id, data) => api.put(`/users/agents/${id}`, data),
  deleteAgent: (id) => api.delete(`/users/agents/${id}`),
  updateWhatsAppConfig: (data) => api.patch('/users/whatsapp-config', data),
};

// WhatsApp API calls
export const whatsappAPI = {
  sendMessage: (data) => api.post('/whatsapp/send-message', data),
};

export default api;
