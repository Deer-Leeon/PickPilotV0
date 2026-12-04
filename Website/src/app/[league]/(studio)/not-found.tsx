import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";
import { DEFAULT_LEAGUE, routes } from "@/lib/routes";

/** Shown inside the Studio frame when a league or page is not there. */
export default function StudioNotFound() {
  return (
    <div className="flex min-h-0 flex-1 flex-col px-4 py-4 sm:px-6">
      <EmptyState
        className="flex-1 rounded-xl bg-card"
        title="Not on the slate"
        description="That page could not be found. It may have been moved, or the link is out of date."
        action={
          <Link href={routes.studioGames(DEFAULT_LEAGUE)} className="rounded-lg bg-accent px-4 py-2.5 text-label font-semibold text-selected-fg hover:brightness-105">
            Back to tonight&apos;s games
          </Link>
        }
      />
    </div>
  );
}
