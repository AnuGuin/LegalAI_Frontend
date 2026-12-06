"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { clearSession, getAccessToken, sessionChange, sessionKeys } from '@/lib/browser-session';

interface User {
  id?: string;
  email: string;
  name: string;
  avatar?: string;
  provider?: string;
  userType?: string;
  role?: string; 
  createdAt?: string;
  lastLoginAt?: string;
}

interface UserContextType {
  user: User | null;
  isCitizen: boolean;
  isLawyer: boolean;
  isFirm: boolean;
  isLoading: boolean;
  login: (user: User) => void;
  logout: () => void;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const normalizeUserType = (type?: string, role?: string): 'citizen' | 'lawyer' | 'firm' | null => {
    const typeToUse = type || role;
    if (!typeToUse) return null;
    const normalized = typeToUse.toLowerCase();
    if (normalized === 'citizen' || normalized === 'user') return 'citizen';
    if (normalized === 'lawyer') return 'lawyer';
    if (normalized === 'firm' || normalized === 'firm_admin' || normalized === 'firm_member') return 'firm';
    return null;
  };

  useEffect(() => {
    let timer: number | undefined;
    let lastToken: string | null = null;
    let lastProfile: string | null = null;

    function sync() {
      window.clearTimeout(timer);
      const token = getAccessToken();
      const profile = localStorage.getItem('user') || localStorage.getItem('lawyerUser');
      if (token && profile) {
        try {
          const claims = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
          const remaining = claims.exp * 1000 - Date.now();
          if (!Number.isFinite(remaining) || remaining <= 0) throw new Error('Expired session');
          if (lastToken !== token || lastProfile !== profile) {
            const parsed = JSON.parse(profile);
            setUser({ ...parsed, id: claims.sub, userType: claims.userType || parsed.userType });
            lastToken = token;
            lastProfile = profile;
          }
          timer = window.setTimeout(sync, Math.min(remaining, 2147483647));
          setIsLoading(false);
          return;
        } catch {
          if (getAccessToken() === token) clearSession();
        }
      }
      lastToken = lastProfile = null;
      setUser(null);
      setIsLoading(false);
    }

    function onStorage(event: StorageEvent) {
      if (event.storageArea === localStorage && (!event.key || sessionKeys.includes(event.key))) sync();
    }

    window.addEventListener(sessionChange, sync);
    window.addEventListener('storage', onStorage);
    window.addEventListener('pageshow', sync);
    window.addEventListener('focus', sync);
    document.addEventListener('visibilitychange', sync);
    sync();
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(sessionChange, sync);
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('pageshow', sync);
      window.removeEventListener('focus', sync);
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);

  const login = (userData: User) => {
    localStorage.setItem('user', JSON.stringify(userData));
    window.dispatchEvent(new Event(sessionChange));
  };

  const logout = () => {
    clearSession();
    setUser(null);
    ['firmUser', 'firmAuthToken', 'firmRefreshToken'].forEach(key => localStorage.removeItem(key));
    setIsLoading(true);
    window.location.replace('/');
  };

  const value: UserContextType = {
    user,
    isCitizen: normalizeUserType(user?.userType, user?.role) === 'citizen',
    isLawyer: normalizeUserType(user?.userType, user?.role) === 'lawyer',
    isFirm: normalizeUserType(user?.userType, user?.role) === 'firm',
    isLoading,
    login,
    logout,
  };

  return (
    <UserContext.Provider value={value}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
}

export function SessionGuard({ role, children }: { role: 'citizen' | 'lawyer'; children: ReactNode }) {
  const { user, isCitizen, isLawyer, isLoading } = useUser();
  const router = useRouter();
  const allowed = role === 'citizen' ? isCitizen : isLawyer;
  useEffect(() => {
    if (!isLoading && !allowed) router.replace(`/auth/${role}?action=login`);
  }, [allowed, isLoading, role, router]);

  return !isLoading && allowed ? <React.Fragment key={user?.id}>{children}</React.Fragment> : null;
}
