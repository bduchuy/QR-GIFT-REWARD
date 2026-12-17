import { createClient } from '@supabase/supabase-js';
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
export const browserSupabase = () => createClient(url, anon);
export function serverSupabase() {
 const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
 if (!url || !key) throw new Error('Thiếu cấu hình Supabase.');
 return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}
export const configured = () => Boolean(url && anon && process.env.SUPABASE_SERVICE_ROLE_KEY);
