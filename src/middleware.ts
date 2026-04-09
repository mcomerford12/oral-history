/**
 * Next.js Edge Middleware
 *
 * Runs on every request at the edge before it reaches any route.
 * Responsibilities:
 *  1. Refresh the Supabase auth session (via updateSession helper)
 *  2. Protect /dashboard/* routes — redirect unauthenticated users to /login
 *  3. Redirect authenticated users away from /login and /signup to /dashboard
 *
 * Public routes (no auth required):
 *  - /               landing page
 *  - /login          sign-in page
 *  - /signup         registration page
 *  - /wahi-pana/...  public place explorer (read-only public content)
 *
 * Edge-compatible: no Node.js APIs, no filesystem access.
 */
import { type NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

/** Routes that require authentication. Matched as prefix. */
const PROTECTED_PREFIXES = ["/dashboard"];

/** Auth routes — authenticated users are bounced away from these. */
const AUTH_ROUTES = ["/login", "/signup"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Always refresh the session and get the current user
  const result = await updateSession(request);

  // updateSession returns either a plain NextResponse (env vars missing)
  // or an object with { response, user }
  if (result instanceof NextResponse) {
    return result;
  }

  const { response, user } = result;

  const isProtected = PROTECTED_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  );

  const isAuthRoute = AUTH_ROUTES.some((route) => pathname === route);

  // Unauthenticated user hitting a protected route → redirect to login
  if (isProtected && !user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    // Preserve the original destination so we can redirect back after sign-in
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Authenticated user hitting /login or /signup → redirect to dashboard
  if (isAuthRoute && user) {
    const dashboardUrl = request.nextUrl.clone();
    dashboardUrl.pathname = "/dashboard/recordings";
    dashboardUrl.search = "";
    return NextResponse.redirect(dashboardUrl);
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths EXCEPT:
     *  - _next/static  (Next.js static files)
     *  - _next/image   (image optimization)
     *  - favicon.ico, sitemap.xml, robots.txt
     *  - /api/*        (API routes handle their own auth)
     *  - .*\\..*       (files with extensions — fonts, images, etc.)
     */
    "/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|api/|.*\\..*).+)",
    // Also run on the root
    "/",
  ],
};
