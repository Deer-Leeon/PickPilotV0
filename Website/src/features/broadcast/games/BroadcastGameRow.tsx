"use client";

import { useEffect, useRef } from "react";
import { ResearchMatchupLink } from "@/components/research/ResearchMatchupLink";
import type { Game, InjuryReportEntry } from "@/data/types";
import { cn } from "@/lib/cn";
import { GameLinesTable } from "../shared/GameLinesTable";

interface BroadcastGameRowProps {
  league: string;
  game: Game;
  awayInjuries: readonly InjuryReportEntry[];
  homeInjuries: readonly InjuryReportEntry[];
  selected: boolean;
  /** Lit from the map, or by the pointer or focus here. */
  lit: boolean;
  onSelect: () => void;
  /** Light this game's flight on the map, or clear it with null. */
  onLight: (gameId: string | null) => void;
  matchupHref: string;
}

/**
 * One game on the board: each team with its record and the players ruled
 * out, its three prices, and the way into the matchup. Clicking or focusing
 * anything in it makes it the chosen game; a price also saves to the slip.
 * Pointing at it or focusing it lights its flight on the map.
 */
export function BroadcastGameRow({ league, game, awayInjuries, homeInjuries, selected, lit, onSelect, onLight, matchupHref }: BroadcastGameRowProps) {
  const ref = useRef<HTMLElement>(null);
  const wasSelected = useRef(selected);
  useEffect(() => {
    // Only a row that becomes the chosen one scrolls, so the first paint keeps the page at its top.
    if (selected && !wasSelected.current) ref.current?.scrollIntoView({ block: "nearest" });
    wasSelected.current = selected;
  }, [selected]);

  const choose = () => {
    if (!selected) onSelect();
  };
  return (
    <article
      ref={ref}
      aria-label={`${game.away.team.fullName} at ${game.home.team.fullName}`}
      aria-current={selected ? "true" : undefined}
      onClick={choose}
      onFocusCapture={() => {
        choose();
        onLight(game.id);
      }}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) onLight(null);
      }}
      onMouseEnter={() => onLight(game.id)}
      onMouseLeave={() => onLight(null)}
      className={cn("cursor-pointer rounded-xl px-4 py-3 transition-colors", selected ? "bg-raised" : lit ? "bg-raised/60" : "bg-card hover:bg-raised/60")}
    >
      <GameLinesTable league={league} game={game} awayInjuries={awayInjuries} homeInjuries={homeInjuries} />
      <div className="mt-2 flex justify-end">
        <ResearchMatchupLink href={matchupHref} />
      </div>
    </article>
  );
}
