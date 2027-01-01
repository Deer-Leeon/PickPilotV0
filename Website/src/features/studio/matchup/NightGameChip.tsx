"use client";

import Link from "next/link";
import { TeamLogo } from "@/components/media/TeamLogo";
import { StarIcon } from "@/components/shell/icons";
import { cn } from "@/lib/cn";
import type { MockupNightGame } from "@/lib/research/studio/mockupNight";
import { nightGameChipDetail, nightGameOpenLabel } from "@/lib/research/studio/nightGameLabel";

/** One night game as a pair of logos. The opened game is filled. A starred game carries a small star. */
export function NightGameChip({
  game,
  own,
  href,
  starred = false,
}: {
  game: MockupNightGame;
  own: boolean;
  href: string;
  starred?: boolean;
}) {
  const detail = nightGameChipDetail(game);
  const live = game.status === "live";
  return (
    <li data-current-pair={own ? "" : undefined} className="relative flex w-[6rem] shrink-0 flex-col items-center">
      <Link
        href={href}
        aria-label={`${nightGameOpenLabel(game)}${starred ? ", starred" : ""}`}
        aria-current={own ? "true" : undefined}
        className={cn(
          "tap-target flex min-h-14 w-full flex-col items-center justify-center gap-0.5 rounded-lg px-0.5 py-1 outline-none hover:bg-raised active:bg-raised focus-visible:ring-2 focus-visible:ring-accent",
          own && "bg-tint hover:bg-tint active:bg-tint",
        )}
      >
        <span className="flex items-center gap-0.5">
          <TeamLogo team={game.away.team} className="size-10!" />
          <TeamLogo team={game.home.team} className="size-10!" />
        </span>
        <span className={cn("flex items-center gap-1 text-caption tabular-nums whitespace-nowrap", own ? "font-semibold text-fg" : "text-fg-muted")}>
          {live ? <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-good animate-live-dot motion-reduce:animate-none" /> : null}
          {detail}
        </span>
      </Link>
      {starred ? (
        <span aria-hidden="true" className="pointer-events-none absolute top-0.5 right-0.5 text-fg-muted">
          <StarIcon className="size-2.5" fill="currentColor" />
        </span>
      ) : null}
    </li>
  );
}
