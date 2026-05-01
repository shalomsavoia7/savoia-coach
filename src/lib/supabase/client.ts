import { createBrowserClient } from '@supabase/ssr';

/**
 * Browser-side Supabase client.
 * Returns an untyped client. After `npx supabase gen types`, you can add
 * <Database> to enforce strict types.
 */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
