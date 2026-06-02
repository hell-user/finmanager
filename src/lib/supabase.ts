import { createClient } from '@supabase/supabase-js';

// Read configuration from Vite environment variables for direct frontend integration with Row Level Security (RLS)
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = (): boolean => {
  return typeof supabaseUrl === 'string' &&
    supabaseUrl.length > 0 &&
    typeof supabaseAnonKey === 'string' &&
    supabaseAnonKey.length > 0 &&
    !supabaseUrl.includes('YOUR_SUPABASE_URL') &&
    !supabaseAnonKey.includes('YOUR_SUPABASE_ANON_KEY');
};

// Lazy initialization of Supabase client to avoid crashes
let supabaseInstance: any = null;

export const getSupabaseClient = () => {
  if (!isSupabaseConfigured()) {
    return null;
  }
  if (!supabaseInstance) {
    try {
      supabaseInstance = createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
        }
      });
    } catch (err) {
      console.error("Failed to initialize Supabase client:", err);
    }
  }
  return supabaseInstance;
};
