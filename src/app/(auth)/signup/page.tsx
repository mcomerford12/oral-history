/**
 * Signup / Registration page — Hoʻokuʻu (Request Access)
 *
 * Public route. Authenticated users are redirected away by middleware.
 *
 * Phase 1 MVP: email + password signup with Supabase Auth.
 * The user record in the public.users table (with role assignment) is created
 * via a Supabase trigger on auth.users insert — role defaults to 'lehulehu'
 * until a Kahu promotes the account.
 */
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function SignupPage() {
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [communityAffiliation, setCommunityAffiliation] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const supabase = createClient();

    const { error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          community_affiliation: communityAffiliation || null,
        },
      },
    });

    if (signUpError) {
      setError(signUpError.message);
      setLoading(false);
      return;
    }

    setSuccess(true);
    setLoading(false);
  }

  if (success) {
    return (
      <div
        lang="en"
        className="flex min-h-full flex-col items-center justify-center px-4 py-12 sm:px-6"
      >
        <div className="w-full max-w-md rounded-xl border border-aina-200 bg-aina-50 p-8 text-center">
          <div className="text-4xl" aria-hidden="true">
            🌺
          </div>
          <h1 className="mt-4 text-xl font-semibold text-gray-900">
            Mahalo! Check your email
          </h1>
          <p className="mt-3 text-sm text-gray-600 leading-relaxed">
            We sent a confirmation link to{" "}
            <strong className="font-medium">{email}</strong>. Click the link to
            verify your account.
          </p>
          <p className="mt-3 text-xs text-gray-500">
            Your account will start with{" "}
            <strong>Lehulehu (general public)</strong> access. A Kahu can
            elevate your role once your community membership is verified.
          </p>
          <Link
            href="/login"
            className="mt-6 inline-block rounded-lg bg-kai-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-kai-700 transition-colors"
          >
            Go to Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div
      lang="en"
      className="flex min-h-full flex-col items-center justify-center px-4 py-12 sm:px-6"
    >
      <div className="w-full max-w-md">
        <div className="text-center">
          <Link
            href="/"
            className="text-2xl font-bold text-kai-700 hover:text-kai-800"
          >
            Papahana Moʻolelo
          </Link>
          <h1 className="mt-6 text-2xl font-semibold text-gray-900">
            Hoʻokuʻu — Request Access
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Create your community account
          </p>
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
              htmlFor="fullName"
              className="block text-sm font-medium text-gray-700"
            >
              Full Name <span className="text-gray-400">(Inoa Piha)</span>
            </label>
            <input
              id="fullName"
              name="fullName"
              type="text"
              autoComplete="name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:border-kai-500 focus:outline-none focus:ring-2 focus:ring-kai-500"
              placeholder="Your full name"
            />
          </div>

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
            <label
              htmlFor="password"
              className="block text-sm font-medium text-gray-700"
            >
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:border-kai-500 focus:outline-none focus:ring-2 focus:ring-kai-500"
              placeholder="At least 8 characters"
            />
          </div>

          <div>
            <label
              htmlFor="communityAffiliation"
              className="block text-sm font-medium text-gray-700"
            >
              Community Affiliation{" "}
              <span className="text-gray-400">(optional)</span>
            </label>
            <input
              id="communityAffiliation"
              name="communityAffiliation"
              type="text"
              value={communityAffiliation}
              onChange={(e) => setCommunityAffiliation(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:border-kai-500 focus:outline-none focus:ring-2 focus:ring-kai-500"
              placeholder="e.g. Waiʻanae, Hāna, Puna…"
            />
            <p className="mt-1 text-xs text-gray-500">
              Helps Kahu verify your community connection.
            </p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-kai-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-kai-700 focus:outline-none focus:ring-2 focus:ring-kai-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? "Creating account…" : "Create Account"}
          </button>

          <p className="text-center text-xs text-gray-500 leading-relaxed">
            By registering you agree to respect the cultural protocols and
            access guidelines set by the community Kahu.
          </p>
        </form>

        <p className="mt-6 text-center text-sm text-gray-500">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-medium text-kai-600 hover:text-kai-700"
          >
            E Komo Mai — Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
