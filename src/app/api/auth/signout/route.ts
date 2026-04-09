/**
 * POST /api/auth/signout
 *
 * Signs the user out of Supabase Auth and redirects to the landing page.
 * Using a POST form submission (not a GET link) is the correct pattern for
 * destructive auth actions — it prevents prefetch-triggered logouts.
 */
import { type NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const supabase = await createClient();

  // Sign out from Supabase — invalidates the refresh token
  const { error } = await supabase.auth.signOut();

  if (error) {
    console.error("[signout] Supabase sign-out error:", error.message);
  }

  // Redirect to home regardless of error — the session cookie will be cleared
  const homeUrl = request.nextUrl.clone();
  homeUrl.pathname = "/";
  homeUrl.search = "";
  return NextResponse.redirect(homeUrl);
}
