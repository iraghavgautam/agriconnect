'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

export interface UserSession {
  id: string;
  name: string;
  phone: string;
  role: 'FARMER' | 'BUYER';
  district: string;
  state: string;
  verified: boolean;
}

interface AuthContextType {
  user: UserSession | null;
  loading: boolean;
  login: (phone: string) => Promise<{ success: boolean; error?: string }>;
  signup: (data: {
    name: string;
    phone: string;
    role: 'FARMER' | 'BUYER';
    district: string;
    state: string;
  }) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserSession | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    let active = true;
    async function hydrateSession() {
      try {
        // Clean up any legacy insecure localStorage key
        if (typeof window !== 'undefined') {
          localStorage.removeItem('agriconnect_user');
        }
        const res = await fetch('/api/auth/me', { credentials: 'same-origin' });
        if (active && res.ok) {
          const data = await res.json();
          setUser(data.user || null);
        } else if (active) {
          setUser(null);
        }
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    }
    hydrateSession();
    return () => {
      active = false;
    };
  }, []);

  const login = async (phone: string) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ phone }),
      });

      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error || 'Login failed' };
      }

      setUser(data.user);

      if (data.user.role === 'FARMER') {
        router.push('/farmer/dashboard');
      } else {
        router.push('/buyer/dashboard');
      }

      return { success: true };
    } catch {
      return { success: false, error: 'Network error. Please try again.' };
    }
  };

  const signup = async (formData: {
    name: string;
    phone: string;
    role: 'FARMER' | 'BUYER';
    district: string;
    state: string;
  }) => {
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error || 'Registration failed' };
      }

      setUser(data.user);

      if (data.user.role === 'FARMER') {
        router.push('/farmer/dashboard');
      } else {
        router.push('/buyer/dashboard');
      }

      return { success: true };
    } catch {
      return { success: false, error: 'Network error. Please try again.' };
    }
  };

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
    } catch {
      // ignore network errors on logout
    }
    // Navigate first to '/' before clearing user state so protected-page useEffects
    // do not race and redirect back to '/login'.
    window.location.href = '/';
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
