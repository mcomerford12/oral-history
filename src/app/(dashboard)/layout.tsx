/**
 * Authenticated dashboard layout.
 *
 * Wraps all /dashboard/* routes. The middleware ensures only authenticated
 * users reach this layout, but we do a server-side check here as defence
 * in depth and to provide the user object to child components via context
 * (Phase 2 — for now, children fetch their own data).
 *
 * DashboardNav is a Server Component and fetches the session independently.
 */
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import DashboardNav from "@/components/layout/DashboardNav";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Double-check auth on the server — middleware is the first line of defence
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="flex min-h-full flex-col">
      <DashboardNav />
      <main
        id="main-content"
        className="flex-1 mx-auto w-full max-w-7xl px-4 py-8 sm:px-6"
      >
        {children}
      </main>
    </div>
  );
}
