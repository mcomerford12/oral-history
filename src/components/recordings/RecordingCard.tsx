/**
 * RecordingCard — shared recording list item component
 *
 * Used in recordings list, moʻolelo detail, and search results.
 * Extracted here so display logic is maintained in one place.
 */
import Link from "next/link";
import { AccessBadge } from "@/components/ui/AccessBadge";
import type { AccessLevel, MediaType } from "@/lib/types/database";

export interface RecordingCardData {
  id: string;
  title: string;
  hawaiian_title: string | null;
  media_type: MediaType;
  duration_seconds: number | null;
  access_level: AccessLevel;
  recorded_at: string | null;
}

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${m}:${String(s).padStart(2, "0")}`;
}

interface RecordingCardProps {
  recording: RecordingCardData;
  /** Sequential number when shown inside an ordered list */
  sequence?: number;
}

export function RecordingCard({ recording, sequence }: RecordingCardProps) {
  return (
    <Link
      href={`/dashboard/recordings/${recording.id}`}
      className="group flex items-start gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm hover:border-kai-300 hover:shadow-md transition-all focus:outline-none focus:ring-2 focus:ring-kai-500 focus:ring-offset-2"
    >
      {sequence != null && (
        <span
          aria-hidden="true"
          className="flex-shrink-0 h-7 w-7 rounded-full bg-kai-100 text-kai-700 text-xs font-semibold flex items-center justify-center"
        >
          {sequence}
        </span>
      )}

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span aria-hidden="true" className="text-base">
            {recording.media_type === "video" ? "🎬" : "🎙"}
          </span>
          <div className="min-w-0">
            {recording.hawaiian_title && (
              <p lang="haw" className="truncate text-xs text-gray-400">
                {recording.hawaiian_title}
              </p>
            )}
            <p className="truncate font-medium text-gray-900 group-hover:text-kai-700">
              {recording.title}
            </p>
          </div>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-gray-500">
          {recording.recorded_at && (
            <span>
              {new Date(recording.recorded_at).toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
              })}
            </span>
          )}
          {recording.duration_seconds != null && (
            <span>{formatDuration(recording.duration_seconds)}</span>
          )}
          <AccessBadge level={recording.access_level} compact />
        </div>
      </div>

      <span
        aria-hidden="true"
        className="ml-2 text-gray-400 group-hover:text-kai-600 transition-colors flex-shrink-0"
      >
        &rarr;
      </span>
    </Link>
  );
}
