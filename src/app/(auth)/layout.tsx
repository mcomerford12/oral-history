/**
 * Layout for authentication pages: /login and /signup.
 *
 * Provides a centered, minimal wrapper — no dashboard nav.
 * Inherits the root layout's html/body.
 */
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-full flex-col bg-gray-50">
      <main id="main-content" className="flex-1">
        {children}
      </main>
    </div>
  );
}
