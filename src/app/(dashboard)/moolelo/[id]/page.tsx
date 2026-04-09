/**
 * Single moʻolelo (story) view
 *
 * Server Component. Fetches the narrative and its associated recordings.
 * RLS ensures kapu moʻolelo return nothing if the user lacks access.
 */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();

  const { data } = await supabase
    .from("moolelo")
    .select("title, hawaiian_title, summary")
    .eq("id", id)
    .single();

  if (!data) return { title: "Moʻolelo Not Found" };

  return {
    title: data.hawaiian_title
      ? `${data.hawaiian_title} — ${data.title}`
      : data.title,
    description: data.summary ?? undefined,
  };
}

export default async function MooleoDetailPage({ params }: PageProps) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: story, error } = await supabase
    .from("moolelo")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !story) {
    notFound();
  }

  // Fetch the linked recordings (in order)
  const recordingIds: string[] = story.recording_ids ?? [];
  const { data: recordings } = recordingIds.length > 0
    ? await supabase
        .from("recordings")
        .select("id, title, hawaiian_title, media_type, duration_seconds, access_level")
        .in("id", recordingIds)
    : { data: [] };

  // Sort recordings to match the ordered recording_ids array
  const orderedRecordings = recordingIds
    .map((rid) => recordings?.find((r) => r.id === rid))
    .filter(Boolean);

  return (
    <div lang="en" className="mx-auto max-w-4xl space-y-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-sm text-gray-500">
        <ol className="flex items-center gap-2">
          <li>
            <Link href="/dashboard/moolelo" className="hover:text-kai-600">
              Nā Moʻolelo
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="truncate text-gray-900 font-medium max-w-xs">
            {story.title}
          </li>
        </ol>
      </nav>

      {/* Header */}
      <header>
        {story.hawaiian_title && (
          <p lang="haw" className="text-sm text-gray-400 mb-1">
            {story.hawaiian_title}
          </p>
        )}
        <h1 className="text-3xl font-bold text-gray-900">{story.title}</h1>

        {story.approved_at && (
          <p className="mt-2 text-sm text-gray-500">
            Kahu-approved{" "}
            {new Date(story.approved_at).toLocaleDateString("en-US", {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </p>
        )}

        {story.themes && story.themes.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {story.themes.map((theme: string) => (
              <span
                key={theme}
                className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700"
              >
                {theme}
              </span>
            ))}
          </div>
        )}
      </header>

      {/* Summary */}
      {(story.summary || story.summary_haw) && (
        <section
          aria-labelledby="summary-heading"
          className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm space-y-4"
        >
          <h2
            id="summary-heading"
            className="text-sm font-semibold uppercase tracking-wider text-gray-400"
          >
            He Kaʻawale — Overview
          </h2>

          {story.summary_haw && (
            <p
              lang="haw"
              className="text-gray-800 leading-relaxed border-l-4 border-kai-200 pl-4"
            >
              {story.summary_haw}
            </p>
          )}

          {story.summary && (
            <p lang="en" className="text-gray-700 leading-relaxed">
              {story.summary}
            </p>
          )}
        </section>
      )}

      {/* Recordings sequence */}
      <section aria-labelledby="recordings-heading">
        <h2
          id="recordings-heading"
          className="text-lg font-semibold text-gray-900"
        >
          Nā Hoʻopaʻa Leo —{" "}
          <span className="font-normal text-gray-500">
            Recordings ({orderedRecordings.length})
          </span>
        </h2>

        {orderedRecordings.length === 0 ? (
          <p className="mt-4 text-sm text-gray-500">
            No recordings linked to this moʻolelo yet.
          </p>
        ) : (
          <ol className="mt-4 space-y-3">
            {orderedRecordings.map((rec, index) => {
              if (!rec) return null;
              return (
                <li key={rec.id} className="flex items-start gap-4">
                  <span
                    aria-hidden="true"
                    className="flex-shrink-0 w-7 h-7 rounded-full bg-kai-100 text-kai-700 text-xs font-semibold flex items-center justify-center mt-0.5"
                  >
                    {index + 1}
                  </span>
                  <Link
                    href={`/dashboard/recordings/${rec.id}`}
                    className="group flex-1 flex items-center justify-between rounded-lg border border-gray-200 bg-white px-4 py-3 hover:border-kai-300 hover:shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-kai-500 focus:ring-offset-1"
                  >
                    <div>
                      {rec.hawaiian_title && (
                        <p lang="haw" className="text-xs text-gray-400">
                          {rec.hawaiian_title}
                        </p>
                      )}
                      <p className="text-sm font-medium text-gray-900 group-hover:text-kai-700">
                        {rec.title}
                      </p>
                      <p className="text-xs text-gray-400 capitalize mt-0.5">
                        {rec.media_type}
                        {rec.duration_seconds != null &&
                          ` · ${Math.floor(rec.duration_seconds / 60)}m`}
                      </p>
                    </div>
                    <span
                      aria-hidden="true"
                      className="text-gray-400 group-hover:text-kai-600"
                    >
                      &rarr;
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
}
