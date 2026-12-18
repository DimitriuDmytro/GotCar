import { createClient } from '@supabase/supabase-js';

/**
 * Звичайні запити йдуть повз кеш Next.js, інакше він зберіг би відповіді бази назавжди.
 * `forCache: true` передають лише всередині unstable_cache: там Next і так не кешує fetch,
 * а явний no-store зриває статичну генерацію сторінки.
 */
export function getSupabaseAdmin({ forCache = false }: { forCache?: boolean } = {}) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || '';
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error('Supabase URL or Service Role key is missing in server environment.');
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: forCache ? {} : { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }) },
  });
}
