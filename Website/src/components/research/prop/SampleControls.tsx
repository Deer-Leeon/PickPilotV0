"use client";

import { useId } from "react";
import { cn } from "@/lib/cn";
import { toggleSeason, type GameCount, type LogFilterChoice } from "@/lib/research/logFilters";
import { DEFAULT_SEASON, OLDER_SEASON, PRIOR_SEASON, type SeasonYear } from "@/lib/season";
import { reflectCount, reflectScope } from "./drawerSync";
import { chipClass, picked } from "./FilterChip";

export const SEASON_NAMES: Readonly<Record<SeasonYear, string>> = { [OLDER_SEASON]: "24/25", [PRIOR_SEASON]: "25/26", [DEFAULT_SEASON]: "26/27" } as Record<SeasonYear, string>;

const COUNTS: readonly GameCount[] = [10, 20];

/** The seasons the chart draws from, and how many of the newest matching games it keeps. */
export function SampleControls({
  choice,
  seasons,
  poolSize,
  onChange,
}: {
  choice: LogFilterChoice;
  /** Seasons he has a log for, oldest first. */
  seasons: readonly SeasonYear[];
  /** Games in the seasons that are on. Stepping down from All starts here. */
  poolSize: number;
  onChange: (choice: LogFilterChoice) => void;
}) {
  const countName = useId().replace(/:/g, "");
  const pickSeason = (year: SeasonYear) => {
    const scope = toggleSeason(choice.scope, year);
    reflectScope(scope);
    onChange({ ...choice, scope });
  };
  const pickCount = (count: GameCount) => {
    reflectCount(count);
    onChange({ ...choice, count });
  };
  const step = (delta: number) => pickCount(Math.min(99, Math.max(1, (choice.count === "all" ? Math.max(poolSize, 1) : choice.count) + delta)));
  return (
    <>
      <fieldset className="flex flex-wrap gap-1.5">
        <legend className="mb-1.5 text-caption font-medium text-fg-muted">Season</legend>
        {seasons.map((year) => (
          <label key={year} className={cn(chipClass, picked)}>
            <input type="checkbox" data-season={year} defaultChecked={choice.scope.includes(year)} onClick={() => pickSeason(year)} aria-label={SEASON_NAMES[year]} className="absolute inset-0 cursor-pointer appearance-none" />
            <span className="pointer-events-none">{SEASON_NAMES[year]}</span>
          </label>
        ))}
      </fieldset>
      <fieldset className="flex flex-wrap items-center gap-1.5">
        <legend className="mb-1.5 w-full text-caption font-medium text-fg-muted">Games</legend>
        {COUNTS.map((count) => (
          <label key={count} className={cn(chipClass, picked)}>
            <input type="radio" name={countName} data-count={String(count)} defaultChecked={choice.count === count} onClick={() => pickCount(count)} onChange={() => pickCount(count)} aria-label={`${count} games`} className="absolute inset-0 cursor-pointer appearance-none" />
            <span className="pointer-events-none">{count}</span>
          </label>
        ))}
        <input type="radio" name={countName} data-count="custom" defaultChecked={choice.count !== 10 && choice.count !== 20} tabIndex={-1} aria-hidden className="sr-only" />
        <span className="ml-auto flex items-center gap-1">
          <button type="button" aria-label="Fewer games" onClick={() => step(-1)} className={cn(chipClass, "bg-control")}>
            −
          </button>
          <span className="min-w-8 text-center text-caption font-semibold tabular-nums text-fg">{choice.count === "all" ? "All" : choice.count}</span>
          <button type="button" aria-label="More games" onClick={() => step(1)} className={cn(chipClass, "bg-control")}>
            +
          </button>
        </span>
      </fieldset>
    </>
  );
}
