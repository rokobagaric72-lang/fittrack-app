import 'react-native-url-polyfill/auto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';
import { env, isBackendConfigured } from './env';
import { secureStorage } from './secureStorage';

/**
 * Supabase client, or `null` when no backend is configured (local mode).
 * Sessions are stored in the encrypted secure storage, never in plain AsyncStorage.
 */
export const supabase: SupabaseClient | null = isBackendConfigured
  ? createClient(env.supabaseUrl, env.supabaseAnonKey, {
      auth: {
        storage: secureStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: Platform.OS === 'web',
        flowType: 'pkce',
      },
    })
  : null;

// Refresh tokens only while the app is in the foreground (recommended for React Native).
if (supabase && Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') void supabase.auth.startAutoRefresh();
    else void supabase.auth.stopAutoRefresh();
  });
}

/** Maps Supabase/network errors to i18n keys without leaking details to the UI. */
export function authErrorKey(error: unknown): string {
  const message = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  const status = typeof error === 'object' && error && 'status' in error ? Number((error as { status: unknown }).status) : 0;
  if (message.includes('invalid login credentials')) return 'errors.invalidCredentials';
  if (message.includes('email not confirmed')) return 'errors.emailNotConfirmed';
  if (status === 429 || message.includes('rate limit')) return 'errors.rateLimited';
  if (message.includes('network') || message.includes('fetch')) return 'errors.network';
  return 'errors.generic';
}
