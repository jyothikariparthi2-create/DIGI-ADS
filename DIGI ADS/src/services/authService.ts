import type { AdminUser } from '@/types';
import { apiClient } from '@/api/client';

const ADMIN_STORAGE_KEY = 'digital_ads_admin_user';
const ADMIN_TOKEN_KEY = 'digital_ads_admin_token';

export const authService = {
  async login(email: string, password: string): Promise<AdminUser> {
    try {
      const { data } = await apiClient.post<{ accessToken: string; user: AdminUser }>(
        '/auth/login',
        { email, password },
      );
      localStorage.setItem(ADMIN_TOKEN_KEY, data.accessToken);
      localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(data.user));
      return data.user;
    } catch (error) {
      const message =
        typeof error === 'object' &&
        error !== null &&
        'response' in error &&
        typeof error.response === 'object' &&
        error.response !== null &&
        'data' in error.response &&
        typeof error.response.data === 'object' &&
        error.response.data !== null &&
        'error' in error.response.data &&
        typeof error.response.data.error === 'string'
          ? error.response.data.error
          : 'Unable to sign in. Check your connection and try again.';
      throw new Error(message);
    }
  },

  logout(): void {
    localStorage.removeItem(ADMIN_STORAGE_KEY);
    localStorage.removeItem(ADMIN_TOKEN_KEY);
  },

  getCurrentUser(): AdminUser | null {
    try {
      const raw = localStorage.getItem(ADMIN_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as AdminUser) : null;
    } catch {
      this.logout();
      return null;
    }
  },

  saveCurrentUser(user: AdminUser): void {
    localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(user));
  },

  isAuthenticated(): boolean {
    return Boolean(localStorage.getItem(ADMIN_TOKEN_KEY));
  },

  async currentUser(): Promise<AdminUser> {
    const { data } = await apiClient.get<{ user: AdminUser }>('/auth/me');
    localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(data.user));
    return data.user;
  },
};
