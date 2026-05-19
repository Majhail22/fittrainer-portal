import { createClient } from '@supabase/supabase-js';

// If local process environment configurations are out of sync, fallback links prevent code crashes
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder-project-id.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-public-api-key-token';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);