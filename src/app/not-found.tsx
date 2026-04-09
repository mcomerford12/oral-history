/**
 * Global 404 — Not Found page
 *
 * Displayed when notFound() is called or a route doesn't match.
 * Also serves as the kapu-aware "not found" for unauthorized content:
 * we return 404 (not 403) for restricted records so their existence
 * is not revealed to unauthorized users.
 */
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ʻAʻole i Loaʻa — Not Found",
};

export default function NotFound() {
  return (
    <div className="flex min-h-full flex-col items-center justify-center px-4 py-24 text-center">
      <p lang="haw" className="text-6xl font-bold text-gray-200">
        404
      </p>
      <h1 className="mt-4 text-2xl font-semibold text-gray-800">
        ʻAʻole i Loaʻa
      </h1>
      <p lang="en" className="mt-2 text-sm text-gray-500">
        The page or record you requested was not found — or you may not have
        access to it.
      </p>
      <p lang="en" className="mt-1 text-xs text-gray-400">
        If you believe you should have access, contact your designated Kahu.
      </p>
      <Link
        href="/"
        lang="en"
        className="mt-8 rounded-lg bg-kai-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-kai-700 transition-colors focus:outline-none focus:ring-2 focus:ring-kai-500 focus:ring-offset-2"
      >
        Return home
      </Link>
    </div>
  );
}
