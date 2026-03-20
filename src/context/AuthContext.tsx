'use client';
import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export type UserRole = 'admin' | 'employee';

interface AuthUser {
  username: string;
  role: UserRole;
}

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  login: (username: string, password: string, role: UserRole) => boolean;
  logout: () => void;
}

const CREDENTIALS: Record<UserRole, { username: string; password: string }> = {
  admin: { username: 'admin', password: 'admin123' },
  employee: { username: 'employee', password: 'emp123' },
};

const AuthContext = createContext<AuthContextType>({
  user: null,
  isLoading: true,
  login: () => false,
  logout: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    try {
      const stored = sessionStorage.getItem('pos_auth');
      if (stored) {
        setUser(JSON.parse(stored));
      }
    } catch {}
    setIsLoading(false);
  }, []);

  const login = (username: string, password: string, role: UserRole): boolean => {
    const cred = CREDENTIALS[role];
    if (username === cred.username && password === cred.password) {
      const authUser: AuthUser = { username, role };
      setUser(authUser);
      sessionStorage.setItem('pos_auth', JSON.stringify(authUser));
      return true;
    }
    return false;
  };

  const logout = () => {
    setUser(null);
    sessionStorage.removeItem('pos_auth');
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

// Routes accessible by employee
export const EMPLOYEE_ROUTES = ['/pos', '/scanner'];
// All app routes (admin has access to all)
export const ALL_ROUTES = ['/', '/pos', '/scanner', '/sales', '/inventory', '/customers', '/wholesaler', '/finance'];
