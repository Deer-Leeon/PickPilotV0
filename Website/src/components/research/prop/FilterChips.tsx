"use client";

import { chipOn, isSeasonRank, type FilterChip, type LogFilterChoice } from "@/lib/research/logFilters";
import type { RankWindow } from "@/lib/research/oppFilterRanks";
import { Chip } from "./FilterChip";
import { RankSections, type TonightRanks } from "./RankChips";
import { RankWindowSwitch } from "./RankWindowSwitch";

/** Chips in the order given. */
function Chips({ chips, choice, tonightRanks, onToggle }: { chips: readonly FilterChip[]; choice: LogFilterChoice; tonightRanks?: TonightRanks; onToggle: (id: string) => void }) {
  if (chips.length === 0) return <p className="text-body text-fg-muted">None of these show up in this sample.</p>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {chips.map((chip) => (
        <Chip key={chip.id} id={chip.id} label={chip.label} on={chipOn(choice.chips, chip.id)} rank={tonightRanks?.[chip.id] ?? null} onToggle={onToggle} />
      ))}
    </div>
  );
}

/** The chip groups. The checked tab shows its group, and each chip is a real checkbox. */
export function FilterChips({
  catalog,
  suggested,
  results,
  nothingFound,
  defense,
  choice,
  tonightRanks,
  playRanksAsOf,
  onToggle,
  onRankWindow,
}: {
  catalog: readonly FilterChip[];
  suggested: readonly FilterChip[];
  results: readonly FilterChip[];
  /** True when the search found no filter, no teammate and nothing to apply. */
  nothingFound: boolean;
  defense: string;
  choice: LogFilterChoice;
  tonightRanks?: TonightRanks;
  playRanksAsOf?: string;
  onToggle: (id: string) => void;
  onRankWindow: (window: RankWindow) => void;
}) {
  const group = (id: FilterChip["group"]) => catalog.filter((chip) => chip.group === id);
  const ranks = group("ranks");
  return (
    <>
      <div data-filter-panel="search">
        {nothingFound ? (
          <p className="text-body text-fg-muted">Nothing matches that search.</p>
        ) : results.length > 0 ? (
          <Chips chips={results} choice={choice} tonightRanks={tonightRanks} onToggle={onToggle} />
        ) : null}
      </div>
      <div data-filter-panel="suggested">
        <Chips chips={suggested} choice={choice} tonightRanks={tonightRanks} onToggle={onToggle} />
      </div>
      <div data-filter-panel="ranks" className="flex flex-col gap-2">
        <p className="text-caption text-fg-muted">Tonight&apos;s rank against {defense}. 1 is the toughest, or the slowest pace.</p>
        {ranks.some((chip) => !isSeasonRank(chip.id)) ? <RankWindowSwitch choice={choice} onChange={onRankWindow} /> : null}
        <RankSections chips={ranks} choice={choice} tonightRanks={tonightRanks} playRanksAsOf={playRanksAsOf} onToggle={onToggle} />
      </div>
      <div data-filter-panel="splits">
        <Chips chips={group("splits")} choice={choice} onToggle={onToggle} />
      </div>
      <div data-filter-panel="stats">
        <Chips chips={group("stats")} choice={choice} onToggle={onToggle} />
      </div>
    </>
  );
}
