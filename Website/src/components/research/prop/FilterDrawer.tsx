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
  chipLabel,
  matchChips,
  suggestedChips,
  toggleChip,
  type GameCount,
  type LogFilterChoice,
  type LogGame,
  type SeasonScope,
} from "@/lib/research/logFilters";
import type { BoxScoreStats } from "@/lib/research/stats";
import { reflectChoice, reflectChips, reflectCount, reflectScope, reflectWindow } from "./drawerSync";
import { Chip, chipClass, FilterChips, picked } from "./FilterChips";
import { TeammateRow, type DrawerTeammate } from "./TeammateRow";

export type { DrawerTeammate };

const SEASONS: readonly { scope: SeasonScope; label: string }[] = [
  { scope: "season", label: "This season" },
  { scope: "prior", label: "2025" },
  { scope: "both", label: "Both" },
];

const COUNTS: readonly { count: GameCount; label: string }[] = [
  { count: 10, label: "10" },
  { count: 20, label: "20" },
  { count: "all", label: "All" },
];

const TABS = [
  { id: "suggested", label: "Suggested" },
  { id: "splits", label: "Splits" },
  { id: "stats", label: "Stats" },
  { id: "ranks", label: "Opp Rankings" },
] as const;

/**
 * The chart's filters. Season and the game count sit above a search, then the
 * chips the saved log can actually answer. Opp Rankings is the points his
 * position group scored on that opponent before the game. Teammates sit under every tab.
 */
export function FilterDrawer({
  current,
  prior,
  choice,
  tonight,
  teammates,
  stat,
  defense,
  hideClear = false,
  onChange,
  className,
  hasPrior = prior.length > 0,
}: {
  current: readonly (LogGame & BoxScoreStats)[];
  prior: readonly (LogGame & BoxScoreStats)[];
  choice: LogFilterChoice;
  tonight: string;
  /** His teammates. The row keeps the ones who have missed a game in this pool. */
  teammates: readonly DrawerTeammate[];
  stat: StatId;
  /** "guards", "forwards", or "centers". */
  defense: string;
  /** The card pins Clear all beside Filters, so the drawer leaves that button out. */
  hideClear?: boolean;
  onChange: (choice: LogFilterChoice) => void;
  className?: string;
  /** Last season stays off when that log is empty. */
  hasPrior?: boolean;
}) {
  const scopeName = useId().replace(/:/g, "");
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
    const games = applyLogFilters(current, prior, [], { scope: choice.scope, count: "all", chips: [] }).games;
    return { catalog: availableChips(games), poolSize: games.length, pool: games };
  }, [current, prior, choice.scope]);
  const searching = query.trim().length > 0;
  const choiceKey = `${choice.scope}|${String(choice.count)}|${[...choice.chips].sort().join(",")}`;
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
  const pickScope = (scope: SeasonScope) => {
    reflectScope(scope);
    onChange({ ...choice, scope });
  };
  const pickCount = (count: GameCount) => {
    reflectCount(count);
    onChange({ ...choice, count });
  };
  const toggle = (id: string) => {
    const next = toggleChip(choice, id);
    reflectChips(next.chips);
    onChange(next);
  };
  const clear = () => {
    setQuery("");
    reflectChoice(DEFAULT_LOG_FILTER);
    reflectWindow("l10");
    onChange(DEFAULT_LOG_FILTER);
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
        {(hasPrior ? SEASONS : SEASONS.filter((season) => season.scope === "season")).map((season) => (
          <label key={season.scope} className={cn(chipClass, picked)}>
            <input type="radio" name={scopeName} data-scope={season.scope} defaultChecked={choice.scope === season.scope} onClick={() => pickScope(season.scope)} onChange={() => pickScope(season.scope)} aria-label={season.label} className="absolute inset-0 cursor-pointer appearance-none" />
            <span className="pointer-events-none">{season.label}</span>
          </label>
        ))}
      </fieldset>
      <fieldset className="flex flex-wrap items-center gap-1.5">
        <legend className="mb-1.5 w-full text-caption font-medium text-fg-muted">Games</legend>
        {COUNTS.map((item) => (
          <label key={item.label} className={cn(chipClass, picked)}>
            <input type="radio" name={countName} data-count={String(item.count)} defaultChecked={choice.count === item.count} onClick={() => pickCount(item.count)} onChange={() => pickCount(item.count)} aria-label={item.count === "all" ? "All games" : `${item.label} games`} className="absolute inset-0 cursor-pointer appearance-none" />
            <span className="pointer-events-none">{item.label}</span>
          </label>
        ))}
        <input type="radio" name={countName} data-count="custom" defaultChecked={choice.count !== 10 && choice.count !== 20 && choice.count !== "all"} tabIndex={-1} aria-hidden className="sr-only" />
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
          {choice.chips.map((id) => (
            <Chip key={id} id={id} on onToggle={toggle} label={id.startsWith("out:") ? lastName(teammates.find((person) => person.id === id.slice(4))?.name ?? id.slice(4)) : chipLabel(id, catalog)} />
          ))}
        </div>
      ) : null}
      <div role="radiogroup" aria-label="Filter groups" className="flex flex-nowrap gap-1">
        {TABS.map((item) => (
          <label key={item.id} className="relative cursor-pointer whitespace-nowrap border-b-2 border-transparent px-1 py-1 text-caption text-fg-muted has-[:checked]:!border-indicator has-[:checked]:!font-semibold has-[:checked]:!text-fg max-sm:inline-flex max-sm:h-11 max-sm:items-center">
            <input type="radio" name={tabName} data-filter-tab={item.id} defaultChecked={item.id === "suggested"} aria-label={item.label} className="absolute inset-0 cursor-pointer appearance-none" />
            <span className="pointer-events-none">{item.label}</span>
          </label>
        ))}
      </div>
      <FilterChips catalog={catalog} suggested={suggestedChips(catalog, tonight)} results={matchChips(catalog, query)} defense={defense} choice={choice} onToggle={toggle} />
      <TeammateRow teammates={teammates} games={pool} stat={stat} choice={choice} onToggle={toggle} />
    </div>
  );
}
