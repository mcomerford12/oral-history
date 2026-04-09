/**
 * Login page — E Komo Mai (Welcome / Sign In)
 *
 * Public route. Authenticated users are redirected to /dashboard/recordings
 * by middleware before this page renders.
 *
 * This is a Client Component so we can use the browser Supabase client for
 * the sign-in flow and handle form state reactively.
 */
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? "/dashboard/recordings";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const supabase = createClient();

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (signInError) {
      setError(signInError.message);
      setLoading(false);
      return;
    }

    // Redirect to the intended page (or recordings dashboard)
    router.push(next);
    router.refresh(); // Ensure Server Components see the new session
  }

  return (
    <div
      lang="en"
      className="flex min-h-full flex-col items-center justify-center px-4 py-12 sm:px-6"
    >
      <div className="w-full max-w-md">
        {/* Logo / wordmark */}
        <div className="text-center">
          <Link
            href="/"
            className="text-2xl font-bold text-kai-700 hover:text-kai-800"
          >
            Papahana Moʻolelo
          </Link>
          <h1 className="mt-6 text-2xl font-semibold text-gray-900">
            E Komo Mai
          </h1>
          <p className="mt-1 text-sm text-gray-500">Sign in to your account</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-8 space-y-5 rounded-xl border border-gray-200 bg-white p-8 shadow-sm"
        >
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-lehua-200 bg-lehua-50 px-4 py-3 text-sm text-lehua-800"
            >
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-gray-700"
            >
              Email address
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:border-kai-500 focus:outline-none focus:ring-2 focus:ring-kai-500"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="password"
                className="block text-sm font-medium text-gray-700"
              >
                Password
              </label>
              {/* TODO: implement forgot-password flow */}
              <span className="text-xs text-gray-400">Forgot password?</span>
            </div>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:border-kai-500 focus:outline-none focus:ring-2 focus:ring-kai-500"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-kai-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-kai-700 focus:outline-none focus:ring-2 focus:ring-kai-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? "Signing in…" : "E Komo Mai — Sign In"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-500">
          Not a member yet?{" "}
          <Link
            href="/signup"
            className="font-medium text-kai-600 hover:text-kai-700"
          >
            Request access
          </Link>
        </p>
        <p className="mt-3 text-center text-xs text-gray-400">
          Access to this platform is governed by community protocols. If you
          believe you should have access, contact your designated Kahu.
        </p>
      </div>
    </div>
  );
}
