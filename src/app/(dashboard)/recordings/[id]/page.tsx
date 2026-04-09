/**
 * Single recording view — dynamic route /dashboard/recordings/[id]
 *
 * Server Component. Fetches recording, participants, and transcriptions.
 * RLS on the recordings table ensures the user can only load records
 * they are permitted to see — a 404 is returned for unauthorized access
 * so as not to leak the existence of kapu content.
 */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { AccessLevel } from "@/lib/types/database";

interface PageProps {
  params: Promise<{ id: string }>;
}

const ACCESS_LABELS: Record<AccessLevel, string> = {
  akea: "Akea — Public",
  kaiaulu: "Kaiāulu — Community",
  ohana: "ʻOhana — Family",
  kapu: "Kapu — Restricted",
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();

  const { data: recording } = await supabase
    .from("recordings")
    .select("title, hawaiian_title, description")
    .eq("id", id)
    .single();

  if (!recording) {
    return { title: "Recording Not Found" };
  }

  return {
    title: recording.hawaiian_title
      ? `${recording.hawaiian_title} — ${recording.title}`
      : recording.title,
    description: recording.description ?? undefined,
  };
}

export default async function RecordingDetailPage({ params }: PageProps) {
  const { id } = await params;
  const supabase = await createClient();

  // Fetch recording — RLS returns null if user lacks access (treat as 404)
  const { data: recording, error } = await supabase
    .from("recordings")
    .select("*")
    .eq("id", id)
    .eq("is_archived", false)
    .single();

  if (error || !recording) {
    notFound();
  }

  // Fetch participants (people linked to this recording)
  const { data: participants } = await supabase
    .from("recording_participants")
    .select(
      `
      id,
      role,
      is_primary_speaker,
      notes,
      people:person_id (
        id,
        full_name,
        hawaiian_name,
        preferred_name
      )
    `
    )
    .eq("recording_id", id)
    .order("is_primary_speaker", { ascending: false });

  // Fetch transcriptions
  const { data: transcriptions } = await supabase
    .from("transcriptions")
    .select("id, language_code, status, full_text, is_machine_generated")
    .eq("recording_id", id)
    .order("language_code");

  const recordedDate = recording.recorded_at
    ? new Date(recording.recorded_at).toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : null;

  const durationLabel =
    recording.duration_seconds != null
      ? (() => {
          const h = Math.floor(recording.duration_seconds / 3600);
          const m = Math.floor((recording.duration_seconds % 3600) / 60);
          const s = recording.duration_seconds % 60;
          return h > 0
            ? `${h}h ${m}m ${s}s`
            : `${m}m ${s}s`;
        })()
      : null;

  return (
    <div lang="en" className="mx-auto max-w-4xl space-y-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-sm text-gray-500">
        <ol className="flex items-center gap-2">
          <li>
            <Link href="/dashboard/recordings" className="hover:text-kai-600">
              Nā Hoʻopaʻa Leo
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="truncate text-gray-900 font-medium max-w-xs">
            {recording.title}
          </li>
        </ol>
      </nav>

      {/* Title block */}
      <header>
        {recording.hawaiian_title && (
          <p lang="haw" className="text-sm text-gray-400 mb-1">
            {recording.hawaiian_title}
          </p>
        )}
        <h1 className="text-3xl font-bold text-gray-900">{recording.title}</h1>

        <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-gray-600">
          {recordedDate && <span>{recordedDate}</span>}
          {recording.recorded_location && (
            <>
              <span aria-hidden="true">&middot;</span>
              <span>{recording.recorded_location}</span>
            </>
          )}
          {durationLabel && (
            <>
              <span aria-hidden="true">&middot;</span>
              <span>{durationLabel}</span>
            </>
          )}
          <span
            className={`badge-${recording.access_level}`}
            aria-label={`Access level: ${ACCESS_LABELS[recording.access_level as AccessLevel]}`}
          >
            {ACCESS_LABELS[recording.access_level as AccessLevel]}
          </span>
        </div>

        {recording.description && (
          <p className="mt-4 text-gray-700 leading-relaxed">
            {recording.description}
          </p>
        )}
      </header>

      {/* Media player placeholder */}
      <section
        aria-labelledby="player-heading"
        className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
      >
        <h2 id="player-heading" className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-4">
          {recording.media_type === "video" ? "Video" : "Audio"}
        </h2>
        {/*
         * Phase 2: Replace with a proper accessible media player.
         * Using the native element as a functional baseline for Phase 1.
         */}
        {recording.media_type === "video" ? (
          // eslint-disable-next-line jsx-a11y/media-has-caption
          <video
            controls
            className="w-full rounded-lg bg-black"
            aria-label={`Video: ${recording.title}`}
          >
            <p>
              Your browser does not support the video element.{" "}
              <a
                href="#transcription-section"
                className="text-kai-600 hover:underline"
              >
                Read the transcription below.
              </a>
            </p>
          </video>
        ) : (
          // eslint-disable-next-line jsx-a11y/media-has-caption
          <audio
            controls
            className="w-full"
            aria-label={`Audio: ${recording.title}`}
          >
            <p>
              Your browser does not support the audio element.{" "}
              <a
                href="#transcription-section"
                className="text-kai-600 hover:underline"
              >
                Read the transcription below.
              </a>
            </p>
          </audio>
        )}
        <p className="mt-3 text-xs text-gray-400">
          Media streaming from Supabase Storage. File: {recording.original_filename}
        </p>
      </section>

      {/* Participants */}
      {participants && participants.length > 0 && (
        <section aria-labelledby="participants-heading">
          <h2
            id="participants-heading"
            className="text-lg font-semibold text-gray-900"
          >
            Nā Mea Kopa —{" "}
            <span className="font-normal text-gray-500">Participants</span>
          </h2>
          <ul role="list" className="mt-4 space-y-2">
            {participants.map((p) => {
              const person = Array.isArray(p.people) ? p.people[0] : p.people;
              if (!person) return null;
              return (
                <li
                  key={p.id}
                  className="flex items-center gap-3 rounded-lg border border-gray-100 bg-white px-4 py-3"
                >
                  <div className="h-8 w-8 rounded-full bg-kai-100 flex items-center justify-center text-kai-700 text-sm font-semibold flex-shrink-0">
                    {(person.preferred_name ?? person.full_name)
                      .charAt(0)
                      .toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900">
                      {person.preferred_name ?? person.full_name}
                      {person.hawaiian_name && (
                        <span lang="haw" className="ml-2 text-xs text-gray-400">
                          ({person.hawaiian_name})
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-gray-500 capitalize">
                      {p.role}
                      {p.is_primary_speaker && (
                        <span className="ml-1.5 text-kai-600 font-medium">
                          · Primary speaker
                        </span>
                      )}
                    </p>
                  </div>
                  <Link
                    href={`/dashboard/people?person=${person.id}`}
                    className="ml-auto text-xs text-kai-600 hover:text-kai-700"
                  >
                    Profile
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Transcriptions */}
      <section id="transcription-section" aria-labelledby="transcriptions-heading">
        <div className="flex items-center justify-between">
          <h2
            id="transcriptions-heading"
            className="text-lg font-semibold text-gray-900"
          >
            Nā Unuhi —{" "}
            <span className="font-normal text-gray-500">Transcriptions</span>
          </h2>
          {/* Phase 2: add transcription editor */}
        </div>

        {transcriptions && transcriptions.length > 0 ? (
          <div className="mt-4 space-y-4">
            {transcriptions.map((t) => (
              <details
                key={t.id}
                className="rounded-xl border border-gray-200 bg-white shadow-sm"
              >
                <summary className="flex cursor-pointer items-center justify-between px-5 py-4 text-sm font-medium text-gray-700 hover:bg-gray-50">
                  <div className="flex items-center gap-3">
                    <span className="uppercase tracking-wider text-xs text-gray-400">
                      {t.language_code}
                    </span>
                    <span
                      className={
                        t.status === "approved"
                          ? "badge-akea"
                          : t.status === "reviewed"
                          ? "badge-kaiaulu"
                          : "badge-kapu"
                      }
                    >
                      {t.status}
                    </span>
                    {t.is_machine_generated && (
                      <span className="text-xs text-gray-400">
                        (machine-generated)
                      </span>
                    )}
                  </div>
                  <span aria-hidden="true" className="text-gray-400">
                    ▾
                  </span>
                </summary>
                <div className="border-t border-gray-100 px-5 py-4">
                  <p
                    lang={t.language_code}
                    className="whitespace-pre-wrap text-sm text-gray-700 leading-relaxed"
                  >
                    {t.full_text ?? (
                      <span className="italic text-gray-400">
                        Transcription text not yet available.
                      </span>
                    )}
                  </p>
                </div>
              </details>
            ))}
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">
            No transcriptions yet. A Mea Hoʻopaʻa or the automated pipeline
            will add one.
          </div>
        )}
      </section>
    </div>
  );
}
