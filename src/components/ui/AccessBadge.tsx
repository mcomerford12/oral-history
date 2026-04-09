/**
 * AccessBadge — shared UI component
 *
 * Renders a culturally-labelled access level badge with appropriate
 * colour coding. Used across recordings, moʻolelo, and wahi pana lists.
 */
import type { AccessLevel } from "@/lib/types/database";

const BADGE_CLASSES: Record<AccessLevel, string> = {
  akea: "badge-akea",
  kaiaulu: "badge-kaiaulu",
  ohana: "badge-ohana",
  kapu: "badge-kapu",
};

const LABELS: Record<AccessLevel, { haw: string; en: string }> = {
  akea: { haw: "Akea", en: "Public" },
  kaiaulu: { haw: "Kaiāulu", en: "Community" },
  ohana: { haw: "ʻOhana", en: "Family" },
  kapu: { haw: "Kapu", en: "Restricted" },
};

interface AccessBadgeProps {
  level: AccessLevel;
  /** If true, show only the Hawaiian name */
  compact?: boolean;
}

export function AccessBadge({ level, compact = false }: AccessBadgeProps) {
  const label = LABELS[level];
  const classes = BADGE_CLASSES[level];

  return (
    <span
      className={classes}
      aria-label={`Access level: ${label.haw} — ${label.en}`}
    >
      {compact ? label.haw : `${label.haw} — ${label.en}`}
    </span>
  );
}
