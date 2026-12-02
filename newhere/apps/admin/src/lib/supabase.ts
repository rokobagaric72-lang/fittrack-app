'use client';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

/** Browser client with the public anon key. Every query is authorised by RLS policies. */
export const supabase: SupabaseClient | null = url && anonKey ? createClient(url, anonKey) : null;

export type StaffRole = 'super_admin' | 'content_editor' | 'content_reviewer' | 'support' | 'moderator' | 'organization_admin';
