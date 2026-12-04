import Link from "next/link";

/**
 * The way into a game's matchup, the same on every game card. A pill of
 * words with no fill at rest, so it never reads as one of the price tiles.
 * `compact` shows only "Matchup" where room is short; the link's name stays
 * "Research matchup".
 */
export function ResearchMatchupLink({ href, compact = false }: { href: string; compact?: boolean }) {
  return (
    <Link
      href={href}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-label font-semibold whitespace-nowrap text-action-fg transition-colors hover:bg-tint"
    >
      {compact ? (
        <span>
          <span className="sr-only">Research </span>Matchup
        </span>
      ) : (
        "Research matchup"
      )}{" "}
      <span aria-hidden="true">→</span>
    </Link>
  );
}
