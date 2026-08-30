import { createBrowserClient } from '@supabase/ssr'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

// createBrowserClient (browser) stores the session in cookies (sb-<ref>-auth-token),
// which is what the SSR middleware/server clients read. It also returns a singleton
// in the browser, so repeated calls are cheap and identity-stable.
export function createClient(): SupabaseClient<Database> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!url || !key || url === 'https://placeholder.supabase.co') {
    throw new Error('Supabase env vars missing. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.')
  }

  // Cast needed: @supabase/ssr@0.6.1 types use the legacy 3-generic SupabaseClient
  // signature while @supabase/supabase-js@2.112 uses the new 5-generic one.
  return createBrowserClient<Database>(url, key) as unknown as SupabaseClient<Database>
}
