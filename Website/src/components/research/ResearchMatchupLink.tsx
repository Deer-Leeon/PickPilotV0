"use client";

import Link from "next/link";
import { touchClass, usePhoneLook } from "@/components/ui/phoneLook";
import { cn } from "@/lib/cn";

/**
 * The way into a game's matchup, the same on every game card. A pill of
 * words with no fill at rest, so it never reads as one of the price tiles.
 * `compact` shows only "Matchup" where room is short; the link's name stays
 * "Research matchup".
 */
export function ResearchMatchupLink({ href, compact = false }: { href: string; compact?: boolean }) {
  const touch = touchClass(usePhoneLook(), "max-sm:min-h-11 max-sm:px-4");
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-label font-semibold whitespace-nowrap text-action-fg transition-colors hover:bg-tint active:bg-tint",
        touch,
      )}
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
