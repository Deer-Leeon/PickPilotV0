"use client";

import { useEffect, useRef } from "react";
import { TeamLogo } from "@/components/media/TeamLogo";
import { TeamWash } from "@/components/media/TeamWash";
import { ResearchMatchupLink } from "@/components/research/ResearchMatchupLink";
import { SlateOddsCell, type SlateCellLook } from "@/components/research/SlateOddsCell";
import type { Game } from "@/data/types";
import { useScrollMemory } from "@/hooks/useScrollMemory";
import { cn } from "@/lib/cn";
import { formatRecord, formatTipTime } from "@/lib/format";
import { openPlayerClick } from "@/lib/openPlayerClick";
import { DataAge } from "../shared/DataAge";

const LIST_ODDS: SlateCellLook = {
  tile: "inline-flex items-center justify-center rounded-md px-1 py-0.5 text-caption max-md:min-h-11",
  empty: "block h-7 w-full rounded-md bg-inset max-md:h-11",
  plain: true,
  compact: true,
};

/**
 * The night's games beside the map: full names, records, and the three prices.
 * On a phone it is the page's main view; `shown` is false while the map has its turn.
 */
export function StudioMapList({
  league,
  games,
  selectedId,
  litId,
  shown,
  onSelect,
  onLight,
  matchupHref,
  gameHref,
}: {
  league: string;
  games: readonly Game[];
  /** Null when no game is chosen. */
  selectedId: string | null;
  litId: string | null;
  shown: boolean;
  onSelect: (gameId: string) => void;
  onLight: (gameId: string | null) => void;
  matchupHref: (game: Game) => string;
  /** Address that chooses this game. The night's first game leaves `game` out. */
  gameHref: (game: Game) => string;
}) {
  const list = useRef<HTMLDivElement>(null);
  useScrollMemory(list);
  return (
    <aside aria-label="Games" data-map-pane="list" className="flex min-h-0 flex-1 flex-col bg-card md:w-96 md:flex-none">
      <div ref={list} data-page-scroller className="min-h-0 flex-1 overflow-y-auto">
        <DataAge kind="odds" games={games} className="px-4 pt-1" />
        <ul className="space-y-1 p-2">
          {games.map((game) => (
            <MapGameRow
              key={game.id}
              league={league}
              game={game}
              selected={game.id === selectedId}
              lit={game.id === litId}
              shown={shown}
              onSelect={() => onSelect(game.id)}
              onLight={onLight}
              matchupHref={matchupHref(game)}
              gameHref={gameHref(game)}
            />
          ))}
        </ul>
      </div>
    </aside>
  );
}

function TeamPrices({ league, game, side, selected }: { league: string; game: Game; side: "away" | "home"; selected: boolean }) {
  const team = side === "away" ? game.away : game.home;
  return (
    <div className="mt-1.5">
      <div className="relative z-0 flex items-center gap-1.5">
        <TeamWash color={team.team.color} />
        <TeamLogo team={team.team} className="size-6!" />
        <p className={cn("min-w-0 flex-1 text-label leading-none text-fg", selected ? "font-bold" : "font-semibold")}>{team.team.fullName}</p>
        <p className="shrink-0 text-caption text-fg-muted tabular-nums">{formatRecord(team.record)}</p>
      </div>
      <div className="pointer-events-auto relative z-10 mt-1 grid grid-cols-3 items-stretch gap-1 pl-8 [&_button]:h-full [&_button]:w-full [&_button]:max-w-none">
        <SlateOddsCell league={league} game={game} market="spread" side={side} layout="stack" look={LIST_ODDS} />
        <SlateOddsCell league={league} game={game} market="moneyline" side={side} layout="stack" look={LIST_ODDS} />
        <SlateOddsCell league={league} game={game} market="total" side={side === "away" ? "over" : "under"} layout="stack" look={LIST_ODDS} />
      </div>
    </div>
  );
}

function MapGameRow({
  league,
  game,
  selected,
  lit,
  shown,
  onSelect,
  onLight,
  matchupHref,
  gameHref,
}: {
  league: string;
  game: Game;
  selected: boolean;
  lit: boolean;
  shown: boolean;
  onSelect: () => void;
  onLight: (gameId: string | null) => void;
  matchupHref: string;
  gameHref: string;
}) {
  const ref = useRef<HTMLLIElement>(null);
  const wasSelected = useRef(selected);
  const wasShown = useRef(shown);
  useEffect(() => {
    if (selected && shown && (!wasSelected.current || !wasShown.current)) ref.current?.scrollIntoView({ block: "nearest" });
    wasSelected.current = selected;
    wasShown.current = shown;
  }, [selected, shown]);

  return (
    <li ref={ref}>
      <article
        aria-current={selected ? "true" : undefined}
        onClick={onSelect}
        onMouseEnter={() => onLight(game.id)}
        onMouseLeave={() => onLight(null)}
        className={cn(
          "relative cursor-pointer rounded-xl p-2",
          selected ? "bg-active" : lit ? "bg-raised/70" : "hover:bg-raised/60 active:bg-raised/60",
        )}
      >
        {/* For the pointer only. A price still saves the pick, and that click chooses this game too. */}
        <a
          href={gameHref}
          aria-hidden="true"
          tabIndex={-1}
          onClick={(event) => {
            openPlayerClick(event, onSelect);
            event.stopPropagation();
          }}
          className="absolute inset-0 z-0 rounded-xl"
        />
        {selected ? <span aria-hidden="true" className="pointer-events-none absolute inset-y-2 left-1 w-1 rounded-full bg-indicator" /> : null}
        <div className="pointer-events-none relative z-10">
          <div className="flex items-baseline justify-between gap-2 pl-2">
            <p className="text-caption text-fg-muted tabular-nums">{formatTipTime(game.startsAt)}</p>
            {game.network ? <p className="text-caption font-medium text-fg-subtle">{game.network}</p> : null}
          </div>
          <TeamPrices league={league} game={game} side="away" selected={selected} />
          <TeamPrices league={league} game={game} side="home" selected={selected} />
        </div>
        <div className="pointer-events-auto relative z-10 mt-1 flex justify-end" onClick={(event) => event.stopPropagation()}>
          <ResearchMatchupLink href={matchupHref} />
        </div>
      </article>
    </li>
  );
}
