"use client";

import { useEffect } from "react";

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function RecordingsError({ error, reset }: ErrorProps) {
  useEffect(() => {
    console.error("[recordings] segment error:", error);
  }, [error]);

  return (
    <div lang="en" className="rounded-xl border border-lehua-200 bg-lehua-50 p-8 text-center">
      <p className="font-semibold text-lehua-800">Failed to load recordings</p>
      <p className="mt-1 text-sm text-lehua-600">
        {error.message ?? "An unexpected error occurred."}
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-4 rounded-lg bg-lehua-600 px-4 py-2 text-sm font-medium text-white hover:bg-lehua-700 transition-colors"
      >
        Try again
      </button>
    </div>
  );
}
