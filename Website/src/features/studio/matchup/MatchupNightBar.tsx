"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { SideScroller } from "@/components/ui/SideScroller";
import type { LiveHeader } from "@/lib/research/studio/liveHeader";
import type { MockupNightGame } from "@/lib/research/studio/mockupNight";
import { neighborNightGame, phoneNightOrder, splitNightStrip } from "@/lib/research/studio/nightStrip";
import { NightGameChip } from "./NightGameChip";
import { NightScoreMark } from "./NightScoreMark";
import { useNightPins } from "./useNightPins";

function scrollCurrentIntoView(row: HTMLElement | null) {
  const scroller = row?.querySelector<HTMLElement>(".overflow-x-auto");
  const pair = row?.querySelector<HTMLElement>("[data-current-pair]");
  if (!scroller || !pair) return;
  const box = scroller.getBoundingClientRect();
  const mark = pair.getBoundingClientRect();
  const delta = mark.left - box.left - (box.width - mark.width) / 2;
  const max = scroller.scrollWidth - scroller.clientWidth;
  scroller.scrollLeft = Math.max(0, Math.min(max, scroller.scrollLeft + delta));
}

function ChipRow({
  games,
  currentId,
  hrefFor,
  label,
  starred,
}: {
  games: readonly MockupNightGame[];
  currentId: string;
  hrefFor: (game: MockupNightGame) => string;
  label: string;
  starred: (gameId: string) => boolean;
}) {
  const row = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    scrollCurrentIntoView(row.current);
  }, [currentId, games]);
  return (
    <div ref={row} className="min-w-0">
      <SideScroller className="py-1">
        <ul role="list" aria-label={label} className="flex w-max gap-0.5">
          {games.map((game) => (
            <NightGameChip key={game.id} game={game} own={game.id === currentId} href={hrefFor(game)} starred={starred(game.id)} />
          ))}
        </ul>
      </SideScroller>
    </div>
  );
}

function StepLink({ href, label, children }: { href: string; label: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="tap-target flex min-h-11 min-w-11 items-center justify-center rounded-lg text-title font-semibold text-fg outline-none hover:bg-raised active:bg-raised focus-visible:ring-2 focus-visible:ring-accent"
    >
      {children}
    </Link>
  );
}

/**
 * The Matchup night strip: up to five games on the left, the opened score
 * in the middle, and the rest of the night scrolling on the right. On a
 * phone the score sits above one row of the night, with previous and next.
 */
export function MatchupNightBar({
  league,
  date,
  games,
  current,
  hrefFor,
  label,
  live = null,
}: {
  league: string;
  date: string;
  games: readonly MockupNightGame[];
  current: MockupNightGame;
  hrefFor: (game: MockupNightGame) => string;
  label: string;
  live?: LiveHeader | null;
}) {
  const pins = useNightPins(league, date);
  const split = splitNightStrip(games, pins.ids, current.id);
  const phoneGames = phoneNightOrder(games, pins.ids);
  const previous = neighborNightGame(games, current.id, -1);
  const next = neighborNightGame(games, current.id, 1);

  return (
    <div className="@container">
      <div className="sm:hidden">
        <div className="flex items-stretch justify-between gap-1">
          {previous ? (
            <StepLink href={hrefFor(previous)} label="Previous game">
              ‹
            </StepLink>
          ) : (
            <span className="min-h-11 min-w-11" />
          )}
          <NightScoreMark game={current} live={live} />
          {next ? (
            <StepLink href={hrefFor(next)} label="Next game">
              ›
            </StepLink>
          ) : (
            <span className="min-h-11 min-w-11" />
          )}
        </div>
        <div className="mt-0.5">
          <ChipRow games={phoneGames} currentId={current.id} hrefFor={hrefFor} label={label} starred={pins.pinned} />
        </div>
      </div>
      <div className="hidden items-stretch gap-2 sm:grid sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        <div data-night-left="" className="min-w-0">
          <ChipRow games={split.left} currentId={current.id} hrefFor={hrefFor} label={`${label}, starred`} starred={pins.pinned} />
        </div>
        <NightScoreMark game={current} live={live} />
        <div data-night-right="" className="min-w-0">
          <ChipRow games={split.right} currentId={current.id} hrefFor={hrefFor} label={`${label}, other games`} starred={pins.pinned} />
        </div>
      </div>
    </div>
  );
}
