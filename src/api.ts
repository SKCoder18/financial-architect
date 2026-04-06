import axios from 'axios';
import { User, Transaction, Bank } from './types';

const API_BASE_URL = 'http://localhost:5000/api';

const api = axios.create({ baseURL: API_BASE_URL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const authApi = {
  loginGoogle: (userData: { email: string; name: string; picture?: string }) =>
    api.post<{ token: string; user: User }>('/auth/google', userData),
};

export const userApi = {
  getProfile: () => api.get<User>('/user/profile'),
  updateProfile: (data: Partial<User>) => api.put<User>('/user/profile', data),
};

export const bankApi = {
  listBanks: () => api.get<Bank[]>('/banks'),
  connectBank: (bankId: string) => api.post<{ success: boolean; user: User }>('/banks/connect', { bankId }),
  disconnectBank: (bankId: string) => api.post<{ success: boolean; connectedBanks: string[] }>('/banks/disconnect', { bankId }),
};

export const transactionApi = {
  listTransactions: () => api.get<Transaction[]>('/transactions'),
  addTransaction: (data: Partial<Transaction>) => 
    api.post<{ success: boolean; transaction: Transaction; user: User }>('/transactions', data),
};

export const mobileAuthApi = {
  sendOtp: (phone: string) => api.post<{ success: boolean; otp?: string }>('/auth/mobile/send-otp', { phone }),
  verifyOtp: (phone: string, otp: string) => api.post<{ success: boolean; isNewUser: boolean }>('/auth/mobile/verify-otp', { phone, otp }),
};

export default api;
