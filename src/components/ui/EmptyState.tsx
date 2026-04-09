/**
 * EmptyState — zero-data placeholder
 *
 * Displays a friendly empty state with an optional call-to-action.
 * Used when Supabase queries return zero rows.
 */
import type { ReactNode } from "react";

interface EmptyStateProps {
  /** Main Hawaiian label */
  hawaiianLabel?: string;
  /** English heading */
  heading: string;
  /** Descriptive body text */
  description?: string;
  /** Optional CTA button/link rendered below */
  action?: ReactNode;
}

export function EmptyState({
  hawaiianLabel,
  heading,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="rounded-xl border border-dashed border-gray-300 bg-white p-12 text-center">
      {hawaiianLabel && (
        <p lang="haw" className="text-sm text-gray-400 mb-1">
          {hawaiianLabel}
        </p>
      )}
      <h3
        lang="en"
        className="text-base font-semibold text-gray-700"
      >
        {heading}
      </h3>
      {description && (
        <p lang="en" className="mt-2 text-sm text-gray-500">
          {description}
        </p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
