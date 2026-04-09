/**
 * LoadingSpinner — accessible loading indicator
 *
 * Used inside Suspense boundaries and async loading states.
 * The role="status" + sr-only text ensures screen readers announce the state.
 */
interface LoadingSpinnerProps {
  /** Accessible label for screen readers */
  label?: string;
  size?: "sm" | "md" | "lg";
}

const SIZE_CLASSES = {
  sm: "h-4 w-4 border-2",
  md: "h-8 w-8 border-2",
  lg: "h-12 w-12 border-4",
} as const;

export function LoadingSpinner({
  label = "Loading…",
  size = "md",
}: LoadingSpinnerProps) {
  return (
    <div role="status" className="flex items-center justify-center p-8">
      <div
        className={`animate-spin rounded-full border-gray-200 border-t-kai-600 ${SIZE_CLASSES[size]}`}
        aria-hidden="true"
      />
      <span className="sr-only">{label}</span>
    </div>
  );
}
