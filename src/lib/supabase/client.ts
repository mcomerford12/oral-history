/**
 * Browser-side Supabase client.
 *
 * Use this in Client Components ("use client") only.
 * For Server Components and Route Handlers, use the server client in server.ts.
 *
 * The @supabase/ssr createBrowserClient handles cookie management automatically,
 * keeping the session in sync across tabs and page navigations.
 */
import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/lib/types/database";

/**
 * Returns a typed Supabase client for use in browser (client-side) code.
 *
 * This function is safe to call multiple times — the underlying SDK handles
 * singleton behaviour so only one WebSocket connection is opened.
 */
export function createClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      "Missing Supabase environment variables. " +
        "Copy .env.local.example to .env.local and fill in your project credentials."
    );
  }

  return createBrowserClient<Database>(supabaseUrl, supabaseAnonKey);
}
