"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { lastName } from "@/lib/format";
import { blurOnEnter, SEARCH_INPUT_PROPS } from "@/components/ui/searchInput";
import type { StatId } from "@/data/types";
import {
  DEFAULT_LOG_FILTER,
  isDefaultLogFilter,
  applyLogFilters,
  availableChips,
  activeChipLabel,
  matchChips,
  matchTeammates,
  suggestedChips,
  rankWindowOf,
  toggleChip,
  type GameCount,
  type LogFilterChoice,
  type LogGame,
  type RankWindow,
  teammateOf,
  toggleSeason,
} from "@/lib/research/logFilters";
import { DEFAULT_SEASON, OLDER_SEASON, PRIOR_SEASON, type SeasonYear } from "@/lib/season";
import type { BoxScoreStats } from "@/lib/research/stats";
import { reflectChoice, reflectChips, reflectCount, reflectRankWindow, reflectScope, reflectWindow } from "./drawerSync";
import { Chip, chipClass, picked } from "./FilterChips";
import { FilterChips } from "./FilterChips";
import { FilterRange } from "./FilterRange";
import type { TonightRanks } from "./RankChips";
import { TeammateRow, type DrawerTeammate } from "./TeammateRow";

export type { DrawerTeammate };

const SEASON_BUTTONS: readonly { year: SeasonYear; label: string }[] = [
  { year: OLDER_SEASON, label: "24/25" },
  { year: PRIOR_SEASON, label: "25/26" },
  { year: DEFAULT_SEASON, label: "26/27" },
];

const COUNTS: readonly { count: GameCount; label: string }[] = [
  { count: 10, label: "10" },
  { count: 20, label: "20" },
];

const TABS = [
  { id: "suggested", label: "Suggested" },
  { id: "ranks", label: "Opp Rankings" },
  { id: "splits", label: "Splits" },
  { id: "stats", label: "Stats" },
] as const;

/**
 * The chart's filters. Season and the game count sit above a search, then the
 * chips the saved log can actually answer. Ranking chips show tonight's
 * opponent rank. Teammates sit under every tab.
 */
export function FilterDrawer({
  current,
  prior,
  older = [],
  choice,
  tonight,
  teammates,
  stat,
  defense,
  tonightRanks,
  hideClear = false,
  onChange,
  className,
  hasPrior = prior.length > 0,
  hasOlder = older.length > 0,
}: {
  current: readonly (LogGame & BoxScoreStats)[];
  prior: readonly (LogGame & BoxScoreStats)[];
  older?: readonly (LogGame & BoxScoreStats)[];
  choice: LogFilterChoice;
  tonight: string;
  /** His club's rotation. College leaves this empty. */
  teammates: readonly DrawerTeammate[];
  stat: StatId;
  /** "guards", "forwards", or "centers". */
  defense: string;
  tonightRanks?: TonightRanks;
  /** The card pins Clear all beside Filters, so the drawer leaves that button out. */
  hideClear?: boolean;
  onChange: (choice: LogFilterChoice) => void;
  className?: string;
  /** 25/26 stays off the list when that log is empty. */
  hasPrior?: boolean;
  /** 24/25 stays off the list when that log is empty. */
  hasOlder?: boolean;
}) {
  const countName = useId().replace(/:/g, "");
  const tabName = useId().replace(/:/g, "");
  const [query, setQuery] = useState("");
  const clean = isDefaultLogFilter(choice);
  const [trackedClean, setTrackedClean] = useState(clean);
  if (clean !== trackedClean) {
    setTrackedClean(clean);
    if (clean) setQuery("");
  }
  const { catalog, poolSize, pool } = useMemo(() => {
    const games = applyLogFilters(current, prior, [], { scope: choice.scope, count: "all", chips: [], rankWindow: choice.rankWindow }, older).games;
    return { catalog: availableChips(games, tonight), poolSize: games.length, pool: games };
  }, [current, prior, older, choice.scope, choice.rankWindow, tonight]);
  const searching = query.trim().length > 0;
  const chipHits = matchChips(catalog, query);
  const mateHits = matchTeammates(teammates, query);
  const choiceKey = `${choice.scope.join(",")}|${String(choice.count)}|${rankWindowOf(choice)}|${[...choice.chips].sort().join(",")}`;
  const seen = useRef<string | null>(null);
  useEffect(() => {
    if (seen.current === choiceKey) return;
    const first = seen.current === null;
    seen.current = choiceKey;
    if (!first) reflectChoice(choice);
  }, [choice, choiceKey]);

  const countLabel = choice.count === "all" ? "All" : String(choice.count);
  const counted = (delta: number): LogFilterChoice => {
    const base = choice.count === "all" ? Math.max(poolSize, 1) : choice.count;
    return { ...choice, count: Math.min(99, Math.max(1, base + delta)) };
  };
  const pickSeason = (year: SeasonYear) => {
    const scope = toggleSeason(choice.scope, year);
    reflectScope(scope);
    onChange({ ...choice, scope });
  };
  const listed = SEASON_BUTTONS.filter((season) => season.year === DEFAULT_SEASON || (season.year === PRIOR_SEASON && hasPrior) || (season.year === OLDER_SEASON && hasOlder));
  const pickCount = (count: GameCount) => {
    reflectCount(count);
    onChange({ ...choice, count });
  };
  const toggle = (id: string) => {
    const next = toggleChip(choice, id, pool);
    reflectChips(next.chips);
    onChange(next);
  };
  const clear = () => {
    setQuery("");
    reflectChoice(DEFAULT_LOG_FILTER);
    reflectWindow("l10");
    onChange(DEFAULT_LOG_FILTER);
  };
  const rangeLabels = new Map(catalog.filter((chip) => chip.range).map((chip) => [chip.id, chip.label]));
  const showRankWindow = catalog.some((chip) => chip.range === "rank");
  const pickWindow = (rankWindow: RankWindow) => {
    reflectRankWindow(rankWindow);
    onChange({ ...choice, rankWindow });
  };

  return (
    <div data-filter-body="" data-filtering={searching ? "" : undefined} className={cn("flex min-h-0 flex-col gap-3 overflow-y-auto", hideClear ? "px-3 pt-12 pb-3" : "p-3", className)}>
      {hideClear ? null : (
        <div className="flex justify-end">
          <button type="button" data-clear-filters="" onClick={clear} className={cn("rounded-md px-2 py-1 text-caption font-medium max-sm:h-11", clean ? "text-fg-subtle" : "bg-control text-fg-soft hover:bg-control-hover active:bg-control-hover")}>
            Clear all
          </button>
        </div>
      )}
      <fieldset className="flex flex-wrap gap-1.5">
        <legend className="mb-1.5 text-caption font-medium text-fg-muted">Season</legend>
        {listed.map((season) => (
          <label key={season.year} className={cn(chipClass, picked)}>
            <input type="checkbox" data-season={season.year} defaultChecked={choice.scope.includes(season.year)} onClick={() => pickSeason(season.year)} aria-label={season.label} className="absolute inset-0 cursor-pointer appearance-none" />
            <span className="pointer-events-none">{season.label}</span>
          </label>
        ))}
      </fieldset>
      <fieldset className="flex flex-wrap items-center gap-1.5">
        <legend className="mb-1.5 w-full text-caption font-medium text-fg-muted">Games</legend>
        {COUNTS.map((item) => (
          <label key={item.label} className={cn(chipClass, picked)}>
            <input type="radio" name={countName} data-count={String(item.count)} defaultChecked={choice.count === item.count} onClick={() => pickCount(item.count)} onChange={() => pickCount(item.count)} aria-label={`${item.label} games`} className="absolute inset-0 cursor-pointer appearance-none" />
            <span className="pointer-events-none">{item.label}</span>
          </label>
        ))}
        <input type="radio" name={countName} data-count="custom" defaultChecked={choice.count !== 10 && choice.count !== 20} tabIndex={-1} aria-hidden className="sr-only" />
        <span className="ml-auto flex items-center gap-1">
          <button type="button" aria-label="Fewer games" onClick={() => pickCount(counted(-1).count)} className={cn(chipClass, "bg-control")}>
            −
          </button>
          <span className="min-w-8 text-center text-caption font-semibold tabular-nums text-fg">{countLabel}</span>
          <button type="button" aria-label="More games" onClick={() => pickCount(counted(1).count)} className={cn(chipClass, "bg-control")}>
            +
          </button>
        </span>
      </fieldset>
      <input {...SEARCH_INPUT_PROPS} value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={blurOnEnter} aria-label="Search filters" placeholder="Search filters" className="w-full rounded-md bg-control px-2.5 py-1.5 text-name text-fg placeholder:text-fg-muted max-sm:h-11" />
      {choice.chips.length > 0 ? (
        <div className="flex flex-wrap gap-1.5" aria-label="Active filters">
          {choice.chips.map((token) => (
            <Chip
              key={token}
              id={token.split(":")[0] === "opp" || teammateOf(token) ? token : (token.split(":")[0] ?? token)}
              on
              onToggle={toggle}
              label={teammateChip(token, teammates) ?? activeChipLabel(token, catalog, tonight)}
            />
          ))}
        </div>
      ) : null}
      <FilterRange
        choice={choice}
        labels={rangeLabels}
        games={pool}
        showRankWindow={showRankWindow}
        onRankWindow={pickWindow}
        onChange={(next) => {
          reflectChips(next.chips);
          onChange(next);
        }}
      />
      <div role="radiogroup" aria-label="Filter groups" className="flex flex-nowrap gap-1">
        {TABS.map((item) => (
          <label key={item.id} className="relative cursor-pointer whitespace-nowrap border-b-2 border-transparent px-1 py-1 text-caption text-fg-muted has-[:checked]:!border-indicator has-[:checked]:!font-semibold has-[:checked]:!text-fg max-sm:inline-flex max-sm:h-11 max-sm:items-center">
            <input type="radio" name={tabName} data-filter-tab={item.id} defaultChecked={item.id === "suggested"} aria-label={item.label} className="absolute inset-0 cursor-pointer appearance-none" />
            <span className="pointer-events-none">{item.label}</span>
          </label>
        ))}
      </div>
      <FilterChips catalog={catalog} suggested={suggestedChips(catalog, tonight)} results={chipHits} teammateHits={searching ? mateHits.length : 0} defense={defense} choice={choice} tonightRanks={tonightRanks} showRankWindow={showRankWindow} onToggle={toggle} onRankWindow={pickWindow} />
      <TeammateRow teammates={teammates} listed={searching ? mateHits : teammates} games={pool} stat={stat} choice={choice} onToggle={toggle} />
    </div>
  );
}

function teammateChip(token: string, teammates: readonly DrawerTeammate[]): string | null {
  const mate = teammateOf(token);
  if (!mate) return null;
  const name = lastName(teammates.find((person) => person.id === mate.id)?.name ?? mate.id);
  return `${name} ${mate.side === "with" ? "With" : "Without"}`;
}
