'use client';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { clearToken, readToken } from '@/lib/storage';

export interface AuthState {
  token: string | null;
  ready: boolean;
  logout: () => void;
}

export const useAuth = (): AuthState => {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const t = readToken();
    if (!t) {
      router.replace('/login');
      return;
    }
    setToken(t);
    setReady(true);
  }, [router]);

  const logout = useCallback((): void => {
    clearToken();
    setToken(null);
    setReady(false);
    router.replace('/login');
  }, [router]);

  return { token, ready, logout };
};
