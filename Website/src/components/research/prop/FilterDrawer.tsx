"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import type { StatId } from "@/data/types";
import { matchChips, matchTeammates } from "@/lib/research/filterSearch";
import {
  DEFAULT_LOG_FILTER,
  applyLogFilters,
  availableChips,
  chipKey,
  isDefaultLogFilter,
  rankWindowOf,
  suggestedChips,
  toggleChip,
  type LogFilterChoice,
  type LogGame,
  type RankWindow,
} from "@/lib/research/logFilters";
import { DEFAULT_SEASON, OLDER_SEASON, PRIOR_SEASON } from "@/lib/season";
import type { BoxScoreStats } from "@/lib/research/stats";
import { reflectChoice, reflectChips, reflectRankWindow, reflectWindow } from "./drawerSync";
import { Chip } from "./FilterChip";
import { FilterChips } from "./FilterChips";
import { FilterRange } from "./FilterRange";
import { FilterSearch } from "./FilterSearch";
import type { TonightRanks } from "./RankChips";
import { SampleControls } from "./SampleControls";
import { searchOffer, tokenLabel } from "./searchOffer";
import { TeammateRow, type DrawerTeammate } from "./TeammateRow";

export type { DrawerTeammate };

type Log = readonly (LogGame & BoxScoreStats)[];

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
  playRanksAsOf,
  hideClear = false,
  onChange,
  className,
}: {
  current: Log;
  prior: Log;
  older?: Log;
  choice: LogFilterChoice;
  tonight: string;
  /** His club's rotation. College leaves this empty. */
  teammates: readonly DrawerTeammate[];
  stat: StatId;
  /** "guards", "forwards", or "centers". */
  defense: string;
  tonightRanks?: TonightRanks;
  /** The day the play type ranks were read. */
  playRanksAsOf?: string;
  /** The card pins Clear all beside Filters, so the drawer leaves that button out. */
  hideClear?: boolean;
  onChange: (choice: LogFilterChoice) => void;
  className?: string;
}) {
  const tabName = useId().replace(/:/g, "");
  const [query, setQuery] = useState("");
  const clean = isDefaultLogFilter(choice);
  const [trackedClean, setTrackedClean] = useState(clean);
  if (clean !== trackedClean) {
    setTrackedClean(clean);
    if (clean) setQuery("");
  }
  const logs = useMemo(
    () => [{ year: OLDER_SEASON, games: older }, { year: PRIOR_SEASON, games: prior }, { year: DEFAULT_SEASON, games: current }].filter((log) => log.year === DEFAULT_SEASON || log.games.length > 0),
    [older, prior, current],
  );
  const pool = useMemo(
    () => applyLogFilters(current, prior, [], { scope: choice.scope, count: "all", chips: [], rankWindow: choice.rankWindow }, older).games,
    [current, prior, older, choice.scope, choice.rankWindow],
  );
  const catalog = useMemo(() => availableChips(pool, tonight, choice.chips), [pool, tonight, choice.chips]);
  const searching = query.trim().length > 0;
  const found = useMemo(() => searchOffer(query, choice, { catalog, tonight, mates: teammates, logs }), [query, choice, catalog, tonight, teammates, logs]);
  const wanted = new Set(found.tokens.map(chipKey));
  const named = catalog.filter((chip) => wanted.has(chip.id));
  const chipHits = named.length > 0 ? [...new Set([...matchChips(catalog, query), ...named])] : matchChips(catalog, query);
  const mateHits = found.named.length > 0 ? teammates.filter((person) => found.named.includes(person.id)) : matchTeammates(teammates, query);
  const hits = chipHits.length + mateHits.length;
  const ready = found.offer.parts.length > 0;
  // A half-typed name that already lists chips is not a mistake yet.
  const offer = ready || hits === 0 ? found.offer : { ...found.offer, unknown: [] };
  const nothingFound = searching && !ready && hits === 0 && found.offer.notes.length === 0;

  const choiceKey = `${choice.scope.join(",")}|${String(choice.count)}|${rankWindowOf(choice)}|${[...choice.chips].sort().join(",")}`;
  const seen = useRef<string | null>(null);
  useEffect(() => {
    if (seen.current === choiceKey) return;
    const first = seen.current === null;
    seen.current = choiceKey;
    if (!first) reflectChoice(choice);
  }, [choice, choiceKey]);

  const setChips = (next: LogFilterChoice) => {
    reflectChips(next.chips);
    onChange(next);
  };
  const toggle = (id: string) => setChips(toggleChip(choice, id));
  const clear = () => {
    setQuery("");
    reflectChoice(DEFAULT_LOG_FILTER);
    reflectWindow("l10");
    onChange(DEFAULT_LOG_FILTER);
  };
  const apply = () => {
    setQuery("");
    reflectChoice(found.next);
    onChange(found.next);
  };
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
      <SampleControls choice={choice} seasons={logs.map((log) => log.year)} poolSize={pool.length} onChange={onChange} />
      <FilterSearch query={query} offer={offer} onQuery={setQuery} onApply={apply} />
      {choice.chips.length > 0 ? (
        <div className="flex flex-wrap gap-1.5" aria-label="Active filters">
          {choice.chips.map((token) => (
            <Chip key={token} id={token.includes("~") ? chipKey(token) : token} on onToggle={toggle} label={tokenLabel(token, catalog, tonight, teammates)} />
          ))}
        </div>
      ) : null}
      <FilterRange choice={choice} catalog={catalog} games={pool} onRankWindow={pickWindow} onChange={setChips} />
      <div role="radiogroup" aria-label="Filter groups" className="flex flex-nowrap gap-1">
        {TABS.map((item) => (
          <label key={item.id} className="relative cursor-pointer whitespace-nowrap border-b-2 border-transparent px-1 py-1 text-caption text-fg-muted has-[:checked]:!border-indicator has-[:checked]:!font-semibold has-[:checked]:!text-fg max-sm:inline-flex max-sm:h-11 max-sm:items-center">
            <input type="radio" name={tabName} data-filter-tab={item.id} defaultChecked={item.id === "suggested"} aria-label={item.label} className="absolute inset-0 cursor-pointer appearance-none" />
            <span className="pointer-events-none">{item.label}</span>
          </label>
        ))}
      </div>
      <FilterChips catalog={catalog} suggested={suggestedChips(catalog, tonight)} results={chipHits} nothingFound={nothingFound} defense={defense} choice={choice} tonightRanks={tonightRanks} playRanksAsOf={playRanksAsOf} onToggle={toggle} onRankWindow={pickWindow} />
      <TeammateRow teammates={teammates} listed={searching ? mateHits : teammates} games={pool} stat={stat} choice={choice} onToggle={toggle} />
    </div>
  );
}
