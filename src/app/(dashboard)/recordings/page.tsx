/**
 * Recordings list page — Nā Hoʻopaʻa Leo
 *
 * Server Component. Fetches recordings the current user has access to,
 * filtered by their role and the access_level column via Supabase RLS.
 *
 * Phase 1: basic list with access level badges and duration.
 * Phase 2: add full-text search, filter by speaker, date range, island.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { Recording } from "@/lib/types/database";

export const metadata: Metadata = {
  title: "Nā Hoʻopaʻa Leo — Recordings",
  description: "Browse audio and video recordings in the archive.",
};

/** Format seconds into mm:ss or h:mm:ss */
function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${m}:${String(s).padStart(2, "0")}`;
}

const ACCESS_LABELS: Record<Recording["access_level"], string> = {
  akea: "Akea — Public",
  kaiaulu: "Kaiāulu — Community",
  ohana: "ʻOhana — Family",
  kapu: "Kapu — Restricted",
};

export default async function RecordingsPage() {
  const supabase = await createClient();

  // RLS on the recordings table filters automatically based on the user's role
  const { data: recordings, error } = await supabase
    .from("recordings")
    .select(
      "id, title, hawaiian_title, media_type, duration_seconds, access_level, recorded_at, is_archived"
    )
    .eq("is_archived", false)
    .order("recorded_at", { ascending: false })
    .limit(50);

  if (error) {
    // In production this would go to an error monitoring service
    console.error("[recordings/page] Supabase error:", error.message);
  }

  const items = recordings ?? [];

  return (
    <div lang="en">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Nā Hoʻopaʻa Leo
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Recordings — {items.length} available to you
          </p>
        </div>
        <Link
          href="/dashboard/recordings/new"
          className="rounded-lg bg-kai-600 px-4 py-2 text-sm font-semibold text-white hover:bg-kai-700 transition-colors focus:outline-none focus:ring-2 focus:ring-kai-500 focus:ring-offset-2"
        >
          + New Recording
        </Link>
      </div>

      {/* Recording list */}
      {items.length === 0 ? (
        <div className="mt-12 rounded-xl border border-dashed border-gray-300 bg-white p-12 text-center">
          <p className="text-gray-500">
            No recordings found.{" "}
            <Link
              href="/dashboard/recordings/new"
              className="font-medium text-kai-600 hover:text-kai-700"
            >
              Upload the first one.
            </Link>
          </p>
        </div>
      ) : (
        <ul role="list" className="mt-6 space-y-3">
          {items.map((rec) => (
            <li key={rec.id}>
              <Link
                href={`/dashboard/recordings/${rec.id}`}
                className="group flex items-start justify-between rounded-xl border border-gray-200 bg-white p-5 shadow-sm hover:border-kai-300 hover:shadow-md transition-all focus:outline-none focus:ring-2 focus:ring-kai-500 focus:ring-offset-2"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="text-lg"
                    >
                      {rec.media_type === "video" ? "🎬" : "🎙"}
                    </span>
                    <div className="min-w-0">
                      {rec.hawaiian_title && (
                        <p className="truncate text-xs text-gray-400">
                          {rec.hawaiian_title}
                        </p>
                      )}
                      <p className="truncate font-medium text-gray-900 group-hover:text-kai-700">
                        {rec.title}
                      </p>
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-gray-500">
                    {rec.recorded_at && (
                      <span>
                        {new Date(rec.recorded_at).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                    )}
                    {rec.duration_seconds != null && (
                      <span>{formatDuration(rec.duration_seconds)}</span>
                    )}
                    <span
                      className={`badge-${rec.access_level}`}
                    >
                      {ACCESS_LABELS[rec.access_level]}
                    </span>
                  </div>
                </div>
                <span
                  aria-hidden="true"
                  className="ml-4 text-gray-400 group-hover:text-kai-600 transition-colors"
                >
                  &rarr;
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
