"use client";

import { EmptyState } from "@/components/ui/EmptyState";
import type { Game, GameRosters } from "@/data/types";
import { cn } from "@/lib/cn";
import {
  SLATE_FILTERS,
  SLATE_FILTER_EMPTY,
  SLATE_FILTER_HINTS,
  SLATE_FILTER_LABELS,
  matchesSlateFilter,
  nationalTvCount,
  type SlateFilter,
} from "@/lib/research/broadcast/slateFilter";
import { slateTipGroups } from "@/lib/research/broadcast/tipGroups";
import { useBroadcastMatchupHref } from "../useBroadcastMatchupHref";
import { GameLinesLabels } from "../shared/GameLinesTable";
import { BroadcastGameRow } from "./BroadcastGameRow";

interface BroadcastSlateBoardProps {
  league: string;
  /** Every game on the night; the filter narrows them here. */
  games: readonly Game[];
  rosters: Record<string, GameRosters>;
  selectedId: string;
  onSelectGame: (gameId: string) => void;
  /** The game lit on the map, and how a row lights its own. */
  litId: string | null;
  onLight: (gameId: string | null) => void;
  filter: SlateFilter;
  onFilter: (filter: SlateFilter) => void;
  /** The date in links, left out for tonight. */
  dated: string | undefined;
}

/** The night's games as a board: filters, the labelled columns, and the games under their tip time and network. */
export function BroadcastSlateBoard({ league, games, rosters, selectedId, onSelectGame, litId, onLight, filter, onFilter, dated }: BroadcastSlateBoardProps) {
  const matchupHref = useBroadcastMatchupHref(league);
  const groups = slateTipGroups(games.filter((game) => matchesSlateFilter(game, filter)));
  return (
    <section aria-label="Games" className="@container px-3 pb-4 sm:px-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-3">
        <div className="flex gap-1" role="group" aria-label="Show games">
          {SLATE_FILTERS.map((entry) => (
            <button
              key={entry}
              type="button"
              aria-pressed={filter === entry}
              onClick={() => onFilter(entry)}
              className={cn(
                "rounded-full px-3 py-1 text-label whitespace-nowrap transition-colors",
                filter === entry ? "bg-accent-soft text-accent-fg" : "bg-raised text-fg-soft hover:bg-active hover:text-fg",
              )}
            >
              {SLATE_FILTER_LABELS[entry]}
            </button>
          ))}
        </div>
        <p className="text-label text-fg-muted">{SLATE_FILTER_HINTS[filter]}</p>
        <p className="text-label text-fg-muted tabular-nums sm:ml-auto">
          {games.length} {games.length === 1 ? "game" : "games"} · {nationalTvCount(games)} national TV
        </p>
      </div>

      {groups.length === 0 ? (
        <EmptyState title={SLATE_FILTER_EMPTY[filter]} description="Choose All to see every game." className="mt-6" />
      ) : (
        <>
          <div className="sticky top-0 z-10 -mx-3 bg-canvas px-7 py-2 sm:-mx-4 sm:px-8">
            <GameLinesLabels />
          </div>
          <div className="space-y-4">
            {groups.map((group) => (
              <section key={group.key} aria-label={group.label}>
                <h2 className="px-1 pb-1.5 text-label font-semibold text-fg-soft tabular-nums">{group.label}</h2>
                <div className="space-y-2">
                  {group.games.map((game) => (
                    <BroadcastGameRow
                      key={game.id}
                      league={league}
                      game={game}
                      awayInjuries={rosters[game.id]?.away.injuries ?? []}
                      homeInjuries={rosters[game.id]?.home.injuries ?? []}
                      selected={game.id === selectedId}
                      lit={game.id === litId}
                      onSelect={() => onSelectGame(game.id)}
                      onLight={onLight}
                      matchupHref={matchupHref(game.id, dated)}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
