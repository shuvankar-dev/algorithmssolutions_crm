import React, { createContext, useContext, useState, useCallback } from 'react';
import { AuthUser } from '@/types';

interface AuthContextType {
  user: AuthUser | null;
  login: (email: string, password: string) => boolean;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

const ADMIN_CREDENTIALS = { email: 'admin@office.com', password: 'admin123' };

function readStorageJson<T>(key: string, fallback: T): T {
  const raw = localStorage.getItem(key);
  if (!raw) return fallback;

  try {
    return JSON.parse(raw) as T;
  } catch {
    localStorage.removeItem(key);
    return fallback;
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(() => readStorageJson<AuthUser | null>('office_user', null));

  const login = useCallback((email: string, password: string): boolean => {
    if (email === ADMIN_CREDENTIALS.email && password === ADMIN_CREDENTIALS.password) {
      const adminUser: AuthUser = { id: 'admin-1', name: 'Admin', email, type: 'admin' };
      setUser(adminUser);
      localStorage.setItem('office_user', JSON.stringify(adminUser));
      return true;
    }

    const employees = readStorageJson<any[]>('office_employees', []);
    const emp = employees.find(e => e.email === email && e.password === password);
    if (emp) {
      const empUser: AuthUser = { id: emp.id, name: emp.name, email: emp.email, type: 'employee', role: emp.role };
      setUser(empUser);
      localStorage.setItem('office_user', JSON.stringify(empUser));
      return true;
    }
    return false;
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    localStorage.removeItem('office_user');
  }, []);

  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
