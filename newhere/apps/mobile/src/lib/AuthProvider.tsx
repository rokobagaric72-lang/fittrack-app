import type { Session } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { createContext, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import { useAppStore } from '@/store/appStore';
import { cancelReminderNotifications } from './notifications';
import { supabase } from './supabase';

export const PRIVACY_POLICY_VERSION = '2026-12';

interface AuthContextValue {
  /** False when the app runs without backend (local mode). */
  available: boolean;
  loading: boolean;
  session: Session | null;
  email: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<{ needsConfirmation: boolean }>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  updateEmail: (email: string) => Promise<void>;
  exportData: () => Promise<unknown>;
  deleteAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function requireClient() {
  if (!supabase) throw new Error('Backend not configured');
  return supabase;
}

const redirectTo = () => Linking.createURL('/auth/callback');

/** Removes all personal data from this device (used on sign-out and account deletion). */
async function wipeDevice() {
  const { reminders, resetLocalData } = useAppStore.getState();
  await cancelReminderNotifications(reminders.flatMap((r) => r.notificationIds));
  resetLocalData();
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(Boolean(supabase));

  useEffect(() => {
    if (!supabase) return;
    let mounted = true;
    supabase.auth
      .getSession()
      .then(({ data }) => mounted && setSession(data.session))
      .finally(() => mounted && setLoading(false));
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next);
      if (event === 'PASSWORD_RECOVERY') router.push('/auth/reset-password');
      if (next) useAppStore.getState().setSessionMode('account');
    });
    return () => {
      mounted = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      available: Boolean(supabase),
      loading,
      session,
      email: session?.user.email ?? null,
      async signIn(email, password) {
        const { error } = await requireClient().auth.signInWithPassword({ email, password });
        if (error) throw error;
      },
      async signUp(email, password) {
        const { data, error } = await requireClient().auth.signUp({
          email,
          password,
          options: { emailRedirectTo: redirectTo(), data: { privacy_policy_version: PRIVACY_POLICY_VERSION } },
        });
        if (error) throw error;
        return { needsConfirmation: !data.session };
      },
      async signOut() {
        await requireClient().auth.signOut();
        await wipeDevice();
      },
      async requestPasswordReset(email) {
        const { error } = await requireClient().auth.resetPasswordForEmail(email, { redirectTo: redirectTo() });
        if (error) throw error;
      },
      async updatePassword(password) {
        const { error } = await requireClient().auth.updateUser({ password });
        if (error) throw error;
      },
      async updateEmail(email) {
        const { error } = await requireClient().auth.updateUser({ email }, { emailRedirectTo: redirectTo() });
        if (error) throw error;
      },
      async exportData() {
        const { data, error } = await requireClient().rpc('export_my_data');
        if (error) throw error;
        return data;
      },
      async deleteAccount() {
        const client = requireClient();
        const { error } = await client.rpc('delete_my_account');
        if (error) throw error;
        await client.auth.signOut({ scope: 'local' });
        await wipeDevice();
      },
    }),
    [loading, session],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
