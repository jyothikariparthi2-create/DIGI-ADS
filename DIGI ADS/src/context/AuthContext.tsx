import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { AdminUser } from '@/types';
import { authService } from '@/services/authService';

interface AuthContextValue {
  user: AdminUser | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  updateUser: (user: AdminUser) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(() =>
    authService.isAuthenticated() ? authService.getCurrentUser() : null,
  );

  useEffect(() => {
    if (!authService.isAuthenticated()) return;

    let active = true;
    authService.currentUser()
      .then((currentUser) => {
        if (active) setUser(currentUser);
      })
      .catch((error: unknown) => {
        const status =
          typeof error === 'object' && error !== null && 'response' in error &&
          typeof error.response === 'object' && error.response !== null &&
          'status' in error.response ? error.response.status : undefined;

        if (status === 401) {
          authService.logout();
          if (active) setUser(null);
          return;
        }

        console.error('Unable to validate the admin session.', error);
      });

    return () => {
      active = false;
    };
  }, []);

  const login = async (email: string, password: string) => {
    const loggedInUser = await authService.login(email, password);
    setUser(loggedInUser);
  };

  const updateUser = (updatedUser: AdminUser) => {
    authService.saveCurrentUser(updatedUser);
    setUser(updatedUser);
  };

  const logout = () => {
    authService.logout();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        login,
        updateUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
