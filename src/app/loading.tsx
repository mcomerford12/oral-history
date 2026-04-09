/**
 * Global loading UI — shown during root layout suspension.
 *
 * Next.js uses this automatically for the root loading state.
 * Dashboard route-level loading files should be co-located with their routes.
 */
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";

export default function GlobalLoading() {
  return (
    <div className="flex min-h-full items-center justify-center">
      <LoadingSpinner size="lg" label="E kali ana… Loading" />
    </div>
  );
}
