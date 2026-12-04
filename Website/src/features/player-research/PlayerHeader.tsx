"use client";

import { BookBadge } from "@/components/media/BookBadge";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { RememberedMatchupLink } from "@/components/research/RememberedMatchupLink";
import { FilterIcon } from "@/components/shell/icons";
import { GradeBadge } from "@/components/ui/Badge";
import { CONTROL_FILL } from "@/components/ui/Button";
import { Term } from "@/components/ui/Term";
import type { PlayerProp, PlayerResearch } from "@/data/types";
import { propLeg } from "@/features/slip/legs";
import { SlipPriceButton } from "@/features/slip/SlipPriceButton";
import { cn } from "@/lib/cn";
import { explainGrade, explainStat } from "@/lib/glossary";
import { computeHitRate } from "@/lib/research/hitRate";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { formatOdds } from "@/lib/research/odds";
import { STAT_FAMILIES, formatPropLine, getStatValue } from "@/lib/research/stats";

interface PlayerHeaderProps {
  league: string;
  research: PlayerResearch;
  prop: PlayerProp | null;
  filterCount: number;
  filtersOpen: boolean;
  onToggleFilters: () => void;
  onOpenRoster: () => void;
}

/** Who the player is, the prop being researched with its prices, the way back to the game, and the filters button. */
export function PlayerHeader({ league, research, prop, filterCount, filtersOpen, onToggleFilters, onOpenRoster }: PlayerHeaderProps) {
  const { player, team, opponent, isHome, gameLog } = research;
  const matchup = `${isHome ? "vs" : "@"} ${opponent.abbr}`;
  const highlighted = filtersOpen || filterCount > 0;

  // The slip always carries the full-season record, so a pick reads the same wherever it was added.
  const season = prop
    ? computeHitRate(
        gameLog.map((game) => getStatValue(game, prop.stat)),
        prop.line,
      )
    : null;

  // Each side saves on its own; the slip carries that side's season record.
  const sideButton = (prop: PlayerProp, side: "over" | "under") => {
    const { price, book } = prop[side];
    if (price === 0) return null;
    const word = prop.stat === "DD" ? (side === "over" ? "Yes" : "No") : side === "over" ? "O" : "U";
    const leg = propLeg({
      league,
      playerId: player.id,
      playerName: player.name,
      stat: prop.stat,
      line: prop.line,
      side,
      price,
      book,
      matchup,
      hits: side === "over" ? season?.hits : season?.misses,
      sample: season?.total,
    });
    return (
      <SlipPriceButton key={side} leg={leg} className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 font-mono text-caption font-semibold">
        <span>
          {word} {formatOdds(price)}
        </span>
        <BookBadge book={book} />
      </SlipPriceButton>
    );
  };

  // The line keeps its grade beside it; each price wraps as a whole.
  const propRow = prop ? (
    <>
      <span className="mr-1 inline-flex items-center gap-1.5 whitespace-nowrap">
        <span className="font-mono text-label font-bold text-fg">
          {prop.stat === "DD" ? STAT_FAMILIES.DD.label : `Over ${formatPropLine(prop.line, prop.stat)}`}
          <span className="sr-only">, {explainStat(prop.stat).definition}</span>
        </span>
        <Term {...explainGrade(prop.grade)}>
          <GradeBadge grade={prop.grade} />
        </Term>
      </span>
      {sideButton(prop, "over")}
      {sideButton(prop, "under")}
    </>
  ) : (
    <span className="font-mono text-label text-fg-muted">No props posted</span>
  );

  return (
    <div className="@container flex flex-wrap items-center gap-x-2.5 gap-y-2 pb-2.5 sm:gap-x-3.5">
      {/* Below lg the roster lives in a sheet. On wide screens this only shows while the filter drawer has taken the roster's place. */}
      <button
        type="button"
        onClick={onOpenRoster}
        className={cn(
          "shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-label font-medium transition",
          CONTROL_FILL,
          filtersOpen ? "flex" : "flex lg:hidden",
        )}
      >
        <span aria-hidden="true">◂</span> Roster
      </button>
      <PlayerAvatar name={player.name} headshotKey={player.headshotKey} className="size-9 sm:size-11" />
      <div className="min-w-0 flex-1">
        <div className="sm:flex sm:flex-wrap sm:items-center sm:gap-x-2">
          <h1 className="min-w-0 wrap-break-word text-name font-bold tracking-tight text-fg">{player.name}</h1>
          <span className="block font-mono text-caption whitespace-nowrap text-fg-muted">
            {player.position} · {team.abbr} {matchup}
          </span>
          {/* In a narrow header the prices need the room beside Filters, so the way back to the game ends the name line, or goes under it for a long name. */}
          <span className="-my-1.5 ml-auto hidden shrink-0 sm:block @2xl:hidden">
            <RememberedMatchupLink league={league} gameId={research.game.id} compact />
          </span>
        </div>
        <div className="mt-1 hidden flex-wrap items-center gap-1.5 sm:flex" {...flashKey(standOutTargets.prop)}>
          {propRow}
        </div>
      </div>

      <span className="hidden @2xl:block">
        <RememberedMatchupLink league={league} gameId={research.game.id} />
      </span>

      <button
        type="button"
        onClick={onToggleFilters}
        aria-expanded={filtersOpen}
        aria-label={filterCount > 0 ? `Filters, ${filterCount} active` : "Filters"}
        {...flashKey(standOutTargets.filtersButton)}
        className={cn(
          "flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 font-mono text-label transition sm:px-3.5",
          highlighted ? "bg-good font-bold text-on-good shadow-md" : CONTROL_FILL,
        )}
      >
        <FilterIcon className="size-3.5" />
        <span className="hidden sm:inline">Filters</span>
        {filterCount > 0 ? <span>({filterCount})</span> : null}
      </button>

      {/* On phones the prop and its prices get their own line, with the way back to the game at its end. */}
      <div className="flex w-full flex-wrap items-center gap-1.5 sm:hidden">
        <div className="flex flex-wrap items-center gap-1.5" {...flashKey(standOutTargets.prop)}>
          {propRow}
        </div>
        <span className="-mr-3 ml-auto">
          <RememberedMatchupLink league={league} gameId={research.game.id} />
        </span>
      </div>
    </div>
  );
}
