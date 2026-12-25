"use client";

import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
import { TeamLogo } from "@/components/media/TeamLogo";
import { SideScroller } from "@/components/ui/SideScroller";
import { cn } from "@/lib/cn";
import { formatTipTime } from "@/lib/format";
import type { MockupNightGame } from "@/lib/research/studio/mockupNight";
import { StudioLiveMark } from "../StudioLiveMark";

/** Every game on one night, as logo pairs. The current game is filled, and the row scrolls it into view. */
export function TeamSelector({
  games,
  currentId,
  hrefFor,
  label,
  caption,
}: {
  games: readonly MockupNightGame[];
  currentId: string | null;
  hrefFor: (game: MockupNightGame) => string;
  label: string;
  caption?: string;
}) {
  const row = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const scroller = row.current?.querySelector<HTMLElement>(".overflow-x-auto");
    const pair = row.current?.querySelector<HTMLElement>("[data-current-pair]");
    if (!scroller || !pair) return;
    const box = scroller.getBoundingClientRect();
    const mark = pair.getBoundingClientRect();
    const delta = mark.left - box.left - (box.width - mark.width) / 2;
    const max = scroller.scrollWidth - scroller.clientWidth;
    scroller.scrollLeft = Math.max(0, Math.min(max, scroller.scrollLeft + delta));
  }, [currentId, games]);

  return (
    <div ref={row}>
      {caption ? <p className="text-caption text-fg-muted">{caption}</p> : null}
      <SideScroller className={cn("-mx-1 px-1", caption && "mt-2")}>
        <ul role="list" aria-label={label} className="flex w-max gap-1 pb-0.5">
          {games.map((game) => (
            <Pair key={game.id} game={game} own={game.id === currentId} href={hrefFor(game)} />
          ))}
        </ul>
      </SideScroller>
    </div>
  );
}

function Pair({ game, own, href }: { game: MockupNightGame; own: boolean; href: string }) {
  const detail = gameDetail(game);
  const label = `Open ${game.away.rank != null ? `${game.away.rank} ` : ""}${game.away.team.fullName} ${game.neutral === true ? "vs" : "at"} ${game.home.rank != null ? `${game.home.rank} ` : ""}${game.home.team.fullName}${game.neutral === true ? ", Neutral" : ""}, ${detail}`;
  return (
    <li data-current-pair={own ? "" : undefined}>
      <Link
        href={href}
        aria-label={label}
        aria-current={own ? "true" : undefined}
        className={cn(
          "flex min-h-11 flex-col items-center gap-1 rounded-lg px-2 py-1.5 outline-none hover:bg-raised active:bg-raised focus-visible:ring-2 focus-visible:ring-accent",
          own && "bg-tint hover:bg-tint active:bg-tint",
        )}
      >
        <span className="flex items-center gap-1">
          <TeamLogo team={game.away.team} className="size-8!" />
          <TeamLogo team={game.home.team} className="size-8!" />
        </span>
        {game.status === "live" ? (
          <span className={cn("flex items-center gap-1 text-caption tabular-nums whitespace-nowrap", own ? "font-semibold text-fg" : "text-fg-muted")}>
            <StudioLiveMark />
            {game.away.score !== null && game.home.score !== null ? `${game.away.score}–${game.home.score}` : null}
          </span>
        ) : (
          <span className={cn("text-caption tabular-nums whitespace-nowrap", own ? "font-semibold text-fg" : "text-fg-muted")}>{detail}</span>
        )}
      </Link>
    </li>
  );
}

function gameDetail(game: MockupNightGame): string {
  if (game.status === "final") {
    return game.away.score !== null && game.home.score !== null ? `Final ${game.away.score}–${game.home.score}` : "Final";
  }
  if (game.status === "postponed") return "Postponed";
  if (game.status === "live") {
    return game.away.score !== null && game.home.score !== null ? `Live ${game.away.score}–${game.home.score}` : "Live";
  }
  return formatTipTime(game.startsAt);
}
