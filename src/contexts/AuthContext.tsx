import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';
import { authApi, userApi } from '../api';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  loginWithGoogle: (googleUser?: { name: string; email: string; picture?: string }) => Promise<void>;
  loginWithMobile: (phone: string, name: string) => Promise<void>;
  logout: () => void;
  updateUser: (updatedUser: Partial<User>) => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          const res = await userApi.getProfile();
          setUser(res.data);
        } catch {
          localStorage.removeItem('token');
        }
      }
      setLoading(false);
    };
    fetchUser();
  }, []);

  const loginWithGoogle = async (googleUser?: { name: string; email: string; picture?: string }) => {
    const userData = googleUser || {
      email: 'user@gmail.com',
      name: 'Google User',
      picture: `https://api.dicebear.com/7.x/avataaars/svg?seed=google`
    };
    const res = await authApi.loginGoogle(userData);
    localStorage.setItem('token', res.data.token);
    setUser(res.data.user);
  };

  const loginWithMobile = async (phone: string, name: string) => {
    const userData = {
      email: `${phone}@mobile.financialarchitect.in`,
      name,
      picture: `https://api.dicebear.com/7.x/avataaars/svg?seed=${phone}`
    };
    const res = await authApi.loginGoogle(userData);
    localStorage.setItem('token', res.data.token);
    setUser(res.data.user);
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
    // Also sign out from Google if GIS is loaded
    if (typeof window !== 'undefined' && (window as any).google?.accounts?.id) {
      (window as any).google.accounts.id.disableAutoSelect();
    }
  };

  const updateUser = async (updatedFields: Partial<User>) => {
    const merged = { ...user, ...updatedFields } as User;
    setUser(merged);
    try {
      const res = await userApi.updateProfile(updatedFields);
      setUser(res.data);
    } catch (err) {
      setUser(user);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, loginWithGoogle, loginWithMobile, logout, updateUser, setUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
