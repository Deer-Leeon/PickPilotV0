"use client";

import { cn } from "@/lib/cn";
import { chipOn, type FilterChip, type LogFilterChoice } from "@/lib/research/logFilters";
import type { RankWindow } from "@/lib/research/oppFilterRanks";
import { RankChips, type TonightRanks } from "./RankChips";
import { RankWindowSwitch } from "./RankWindowSwitch";

const chipClass = "relative cursor-pointer rounded-full bg-control px-2.5 py-1 text-caption font-medium text-fg-soft hover:bg-control-hover active:bg-control-hover max-sm:inline-flex max-sm:h-11 max-sm:min-w-11 max-sm:items-center max-sm:justify-center";
const picked = "has-[:checked]:!bg-selected has-[:checked]:!font-semibold has-[:checked]:!text-selected-fg";

function Chip({ id, label, on, onToggle }: { id: string; label: string; on: boolean; onToggle: (id: string) => void }) {
  return (
    <label className={cn(chipClass, picked)}>
      <input type="checkbox" data-chip={id} defaultChecked={on} onClick={() => onToggle(id)} aria-label={label} className="absolute inset-0 cursor-pointer appearance-none" />
      <span className="pointer-events-none">{label}</span>
    </label>
  );
}

function Chips({
  chips,
  choice,
  tonightRanks,
  onToggle,
}: {
  chips: readonly FilterChip[];
  choice: LogFilterChoice;
  tonightRanks?: TonightRanks;
  onToggle: (id: string) => void;
}) {
  if (chips.length === 0) return <p className="text-body text-fg-muted">None of these show up in this sample.</p>;
  const ranks = chips.filter((chip) => chip.group === "ranks");
  const rest = chips.filter((chip) => chip.group !== "ranks");
  return (
    <div className="flex flex-col gap-2">
      {rest.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {rest.map((chip) => (
            <Chip key={chip.id} id={chip.id} label={chip.label} on={chipOn(choice.chips, chip.id)} onToggle={onToggle} />
          ))}
        </div>
      ) : null}
      {ranks.length > 0 ? <RankChips chips={ranks} choice={choice} tonightRanks={tonightRanks} onToggle={onToggle} /> : null}
    </div>
  );
}

/** The chip groups. The checked tab shows its group, and each chip is a real checkbox. */
export function FilterChips({
  catalog,
  suggested,
  results,
  teammateHits = 0,
  defense,
  choice,
  tonightRanks,
  showRankWindow = false,
  onToggle,
  onRankWindow,
}: {
  catalog: readonly FilterChip[];
  suggested: readonly FilterChip[];
  results: readonly FilterChip[];
  /** How many teammates the same query found. Search stays open when only a teammate matches. */
  teammateHits?: number;
  defense: string;
  choice: LogFilterChoice;
  tonightRanks?: TonightRanks;
  showRankWindow?: boolean;
  onToggle: (id: string) => void;
  onRankWindow?: (window: RankWindow) => void;
}) {
  const group = (id: FilterChip["group"]) => catalog.filter((chip) => chip.group === id);
  return (
    <>
      <div data-filter-panel="search">
        {results.length === 0 && teammateHits === 0 ? (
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
        {showRankWindow && onRankWindow ? <RankWindowSwitch choice={choice} onChange={onRankWindow} /> : null}
        <RankChips chips={group("ranks")} choice={choice} tonightRanks={tonightRanks} onToggle={onToggle} />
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

export { Chip, chipClass, picked };
