/**
 * Global error boundary — catches unhandled errors in the root layout subtree.
 *
 * Must be a Client Component (Next.js requirement for error.tsx).
 * Provides a recovery action via reset() which re-renders the segment.
 */
"use client";

import { useEffect } from "react";
import Link from "next/link";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    // Phase 2: send to error monitoring (e.g. Sentry)
    console.error("[GlobalError]", error);
  }, [error]);

  return (
    <div
      lang="en"
      className="flex min-h-full flex-col items-center justify-center px-4 py-24 text-center"
    >
      <p aria-hidden="true" className="text-5xl">
        ⚠️
      </p>
      <h1 className="mt-4 text-2xl font-semibold text-gray-800">
        He hewa — Something went wrong
      </h1>
      <p className="mt-2 text-sm text-gray-500 max-w-md">
        An unexpected error occurred. You can try again, or return to the home
        page. If the problem persists, contact your administrator.
      </p>
      {error.digest && (
        <p className="mt-2 text-xs text-gray-400 font-mono">
          Error reference: {error.digest}
        </p>
      )}
      <div className="mt-8 flex gap-4">
        <button
          type="button"
          onClick={reset}
          className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors focus:outline-none focus:ring-2 focus:ring-kai-500 focus:ring-offset-2"
        >
          Try again
        </button>
        <Link
          href="/"
          className="rounded-lg bg-kai-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-kai-700 transition-colors focus:outline-none focus:ring-2 focus:ring-kai-500 focus:ring-offset-2"
        >
          Return home
        </Link>
      </div>
    </div>
  );
}
