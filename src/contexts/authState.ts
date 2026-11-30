import { createContext, useContext } from 'react';

export type UserRole = 'admin' | 'hod' | 'faculty';

export interface AuthUser {
  id: string;
  username: string;
  full_name: string;
  role: UserRole;
  department: string | null;
  campus: string | null;
  must_change_password: boolean;
}

export interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<{ error?: string }>;
  logout: () => Promise<void>;
}

// Keep context identity outside the refreshable provider component module.
export const AuthContext = createContext<AuthContextType | null>(null);

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
};