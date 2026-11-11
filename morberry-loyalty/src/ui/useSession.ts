import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '../lib/api';
import type { User } from '../types/loyalty';

export function useSession() {
  const [user, setUser] = useState<User | null>(null);
  const [walletEnabled, setWalletEnabled] = useState(false);
  const [state, setState] = useState<'loading' | 'anonymous' | 'ready' | 'offline'>('loading');

  const load = useCallback(async () => {
    try {
      const me = await api<{ user: User; walletEnabled: boolean }>('/api/auth/me', { staff: true });
      setUser(me.user);
      setWalletEnabled(me.walletEnabled);
      setState('ready');
    } catch (err) {
      setUser(null);
      setState(err instanceof ApiError && err.status === 401 ? 'anonymous' : 'offline');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const login = useCallback(async (username: string, password: string) => {
    const res = await api<{ user: User }>('/api/auth/login', { method: 'POST', body: { username, password }, staff: true });
    setUser(res.user);
    setState('ready');
    void load();
    return res.user;
  }, [load]);

  const logout = useCallback(async () => {
    await api('/api/auth/logout', { method: 'POST', staff: true }).catch(() => {});
    setUser(null);
    setState('anonymous');
  }, []);

  /** Call when any request returns 401 (session expired). */
  const expired = useCallback(() => {
    setUser(null);
    setState('anonymous');
  }, []);

  return { user, walletEnabled, state, login, logout, expired, reload: load };
}
