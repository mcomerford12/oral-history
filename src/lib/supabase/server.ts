/**
 * Server-side Supabase client.
 *
 * Use this in:
 *   - React Server Components (RSC)
 *   - Route Handlers (app/api/*)
 *   - Server Actions
 *
 * NEVER use this in Client Components. For client-side code, use client.ts.
 *
 * This file uses @supabase/ssr's createServerClient which reads/writes cookies
 * through Next.js's cookies() API so the session persists correctly across
 * server renders and middleware refreshes.
 */
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/lib/types/database";

/**
 * Returns a typed server-side Supabase client.
 *
 * Must be called inside a Server Component, Route Handler, or Server Action
 * where Next.js's cookies() is available.
 *
 * @example
 * // In a Server Component:
 * const supabase = await createClient();
 * const { data: { user } } = await supabase.auth.getUser();
 */
export async function createClient() {
  const cookieStore = await cookies();

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      "Missing Supabase environment variables. " +
        "Copy .env.local.example to .env.local and fill in your project credentials."
    );
  }

  return createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // setAll is called from a Server Component where cookies cannot be
          // mutated. The middleware (middleware.ts) handles session refresh so
          // this is safe to ignore here.
        }
      },
    },
  });
}
