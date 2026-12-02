/**
 * Public runtime configuration. Only EXPO_PUBLIC_* variables are available in the app bundle.
 * Secrets (service-role keys, AI provider keys) must never be configured here.
 */
export const env = {
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
  supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '',
  appVersion: '0.1.0',
} as const;

/** Without a backend the app runs in a clearly labelled local mode (guest only). */
export const isBackendConfigured = Boolean(env.supabaseUrl && env.supabaseAnonKey);
