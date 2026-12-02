import api from '@/lib/api';
import { User } from '@/types';

export const authService = {
  async register(name: string, email: string, password: string): Promise<{ user: User; accessToken: string }> {
    const { data } = await api.post('/auth/register', { name, email, password });
    localStorage.setItem('accessToken', data.accessToken);
    localStorage.setItem('user', JSON.stringify(data.user));
    return data;
  },

  async login(email: string, password: string): Promise<{ user: User; accessToken: string }> {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('accessToken', data.accessToken);
    localStorage.setItem('user', JSON.stringify(data.user));
    return data;
  },

  async me(): Promise<User> {
    const { data } = await api.get('/auth/me');
    localStorage.setItem('user', JSON.stringify(data));
    return data;
  },

  async changePassword(currentPassword: string, newPassword: string) {
    const { data } = await api.put('/auth/change-password', { currentPassword, newPassword });
    return data;
  },

  async logout() {
    try { await api.post('/auth/logout'); } catch { /* sessizce geç */ }
    localStorage.removeItem('accessToken');
    localStorage.removeItem('user');
    window.location.href = '/auth/login';
  },

  getUser(): User | null {
    if (typeof window === 'undefined') return null;
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  },

  isLoggedIn(): boolean {
    if (typeof window === 'undefined') return false;
    return !!localStorage.getItem('accessToken');
  },
};
