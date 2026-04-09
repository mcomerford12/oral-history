/**
 * Supabase auth middleware helper.
 *
 * This module provides updateSession(), which is called by the root Next.js
 * middleware (src/middleware.ts) on every request. It:
 *
 *  1. Reads the current auth cookies from the incoming request
 *  2. Calls Supabase to refresh the session if the access token is expired
 *  3. Writes updated cookies to both the response AND the forwarded request
 *     so Server Components see the refreshed session immediately
 *
 * Keeping the session refresh logic here (separate from route protection logic
 * in middleware.ts) makes both files easier to test and reason about.
 */
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/lib/types/database";

export async function updateSession(request: NextRequest) {
  // Start with a passthrough response we can attach cookies to
  let supabaseResponse = NextResponse.next({ request });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    // In CI / pre-env environments let the request pass through
    return supabaseResponse;
  }

  const supabase = createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        // Write to the request so Server Components pick up the fresh session
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        // Rebuild the response so outgoing Set-Cookie headers are included
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  /**
   * IMPORTANT: Do NOT add any logic between createServerClient and
   * supabase.auth.getUser(). A subtle bug can make it hard to debug issues
   * with users being randomly logged out.
   *
   * getUser() validates the JWT with the Supabase auth server on every call —
   * never rely on session from getSession() alone in middleware.
   */
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return { response: supabaseResponse, user };
}
