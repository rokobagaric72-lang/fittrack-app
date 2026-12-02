'use client';
import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import { supabase, type StaffRole } from './supabase';

interface StaffSession {
  loading: boolean;
  session: Session | null;
  roles: StaffRole[];
  has: (...roles: StaffRole[]) => boolean;
}

const Ctx = createContext<StaffSession>({ loading: true, session: null, roles: [], has: () => false });

export function StaffSessionProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [roles, setRoles] = useState<StaffRole[]>([]);
  const [loading, setLoading] = useState(Boolean(supabase));

  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    const load = async (s: Session | null) => {
      setSession(s);
      if (s) {
        const { data } = await client.from('user_roles').select('role').eq('user_id', s.user.id);
        setRoles(((data ?? []) as { role: StaffRole }[]).map((r) => r.role));
      } else setRoles([]);
      setLoading(false);
    };
    void client.auth.getSession().then(({ data }) => load(data.session));
    const { data } = client.auth.onAuthStateChange((_e, s) => void load(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const has = (...wanted: StaffRole[]) => roles.includes('super_admin') || wanted.some((r) => roles.includes(r));
  return <Ctx.Provider value={{ loading, session, roles, has }}>{children}</Ctx.Provider>;
}

export const useStaff = () => useContext(Ctx);
