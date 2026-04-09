/**
 * Moʻolelo (Stories) list page
 *
 * Server Component. Lists curated narrative collections that link recordings,
 * people, and wahi pana into coherent oral histories.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { AccessLevel } from "@/lib/types/database";

export const metadata: Metadata = {
  title: "Nā Moʻolelo — Stories",
  description:
    "Curated narrative collections preserving the oral histories of Hawaiian communities.",
};

const ACCESS_BADGE: Record<AccessLevel, string> = {
  akea: "badge-akea",
  kaiaulu: "badge-kaiaulu",
  ohana: "badge-ohana",
  kapu: "badge-kapu",
};

const ACCESS_LABELS: Record<AccessLevel, string> = {
  akea: "Akea",
  kaiaulu: "Kaiāulu",
  ohana: "ʻOhana",
  kapu: "Kapu",
};

export default async function MooleoPage() {
  const supabase = await createClient();

  const { data: moolelo, error } = await supabase
    .from("moolelo")
    .select(
      "id, title, hawaiian_title, summary, access_level, themes, recording_ids, approved_at"
    )
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    console.error("[moolelo/page] Supabase error:", error.message);
  }

  const items = moolelo ?? [];

  return (
    <div lang="en">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Nā Moʻolelo</h1>
          <p className="mt-1 text-sm text-gray-500">
            Stories &amp; Oral Histories — {items.length} collections
          </p>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="mt-12 rounded-xl border border-dashed border-gray-300 bg-white p-12 text-center text-sm text-gray-500">
          No moʻolelo have been published yet. Recordings must first be
          collected and approved by a Kahu before appearing here.
        </div>
      ) : (
        <ul role="list" className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((story) => (
            <li key={story.id}>
              <Link
                href={`/dashboard/moolelo/${story.id}`}
                className="group flex h-full flex-col rounded-xl border border-gray-200 bg-white p-5 shadow-sm hover:border-kai-300 hover:shadow-md transition-all focus:outline-none focus:ring-2 focus:ring-kai-500 focus:ring-offset-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    {story.hawaiian_title && (
                      <p
                        lang="haw"
                        className="mb-0.5 text-xs text-gray-400 truncate"
                      >
                        {story.hawaiian_title}
                      </p>
                    )}
                    <h2 className="font-semibold text-gray-900 group-hover:text-kai-700 leading-snug">
                      {story.title}
                    </h2>
                  </div>
                  <span
                    className={`flex-shrink-0 ${ACCESS_BADGE[story.access_level as AccessLevel]}`}
                  >
                    {ACCESS_LABELS[story.access_level as AccessLevel]}
                  </span>
                </div>

                {story.summary && (
                  <p className="mt-3 text-sm text-gray-600 leading-relaxed line-clamp-3">
                    {story.summary}
                  </p>
                )}

                <div className="mt-4 flex items-center gap-3 text-xs text-gray-400">
                  <span>
                    {story.recording_ids?.length ?? 0} recording
                    {(story.recording_ids?.length ?? 0) !== 1 ? "s" : ""}
                  </span>
                  {story.approved_at && (
                    <>
                      <span aria-hidden="true">&middot;</span>
                      <span>
                        Approved{" "}
                        {new Date(story.approved_at).toLocaleDateString(
                          "en-US",
                          { year: "numeric", month: "short" }
                        )}
                      </span>
                    </>
                  )}
                </div>

                {story.themes && story.themes.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {story.themes.slice(0, 4).map((theme: string) => (
                      <span
                        key={theme}
                        className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600"
                      >
                        {theme}
                      </span>
                    ))}
                  </div>
                )}

                <span
                  aria-hidden="true"
                  className="mt-auto pt-4 text-sm font-medium text-kai-600 group-hover:text-kai-700"
                >
                  Read moʻolelo &rarr;
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
