/**
 * Dashboard navigation sidebar / top bar.
 *
 * Server Component — reads the session on the server so the sign-out
 * button can show the user's name without a client fetch.
 *
 * Navigation labels are bilingual: Hawaiian primary, English secondary.
 */
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

const navItems = [
  {
    haw: "Nā Hoʻopaʻa Leo",
    en: "Recordings",
    href: "/dashboard/recordings",
    ariaLabel: "Recordings — Nā Hoʻopaʻa Leo",
  },
  {
    haw: "Nā Moʻolelo",
    en: "Stories",
    href: "/dashboard/moolelo",
    ariaLabel: "Stories — Nā Moʻolelo",
  },
  {
    haw: "Nā Wahi Pana",
    en: "Places",
    href: "/dashboard/wahi-pana",
    ariaLabel: "Storied Places — Nā Wahi Pana",
  },
  {
    haw: "Nā Kānaka",
    en: "People",
    href: "/dashboard/people",
    ariaLabel: "People — Nā Kānaka",
  },
] as const;

export default async function DashboardNav() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const displayName =
    user?.user_metadata?.full_name ?? user?.email ?? "Kānaka";

  return (
    <header className="border-b border-gray-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        {/* Wordmark */}
        <Link
          href="/dashboard/recordings"
          className="text-base font-semibold text-kai-700 hover:text-kai-800 transition-colors"
        >
          Papahana Moʻolelo
        </Link>

        {/* Primary nav */}
        <nav aria-label="Dashboard navigation">
          <ul className="flex items-center gap-1 text-sm">
            {navItems.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-label={item.ariaLabel}
                  className="flex flex-col items-center rounded-lg px-3 py-2 hover:bg-gray-100 transition-colors focus:outline-none focus:ring-2 focus:ring-kai-500"
                >
                  <span className="font-medium text-gray-800">{item.haw}</span>
                  <span lang="en" className="text-xs text-gray-400">
                    {item.en}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* User section */}
        <div lang="en" className="flex items-center gap-3 text-sm">
          <span className="hidden text-gray-600 sm:block">{displayName}</span>
          {/* Sign-out is a form POST to avoid CSRF issues with GET links */}
          <form action="/api/auth/signout" method="POST">
            <button
              type="submit"
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-600 hover:border-gray-400 hover:text-gray-800 transition-colors focus:outline-none focus:ring-2 focus:ring-kai-500 focus:ring-offset-1"
            >
              Sign out
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
