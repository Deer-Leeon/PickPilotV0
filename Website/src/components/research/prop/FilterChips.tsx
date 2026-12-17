"use client";

import { cn } from "@/lib/cn";
import type { FilterChip, LogFilterChoice } from "@/lib/research/logFilters";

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

function Chips({ chips, choice, onToggle }: { chips: readonly FilterChip[]; choice: LogFilterChoice; onToggle: (id: string) => void }) {
  if (chips.length === 0) return <p className="text-body text-fg-muted">None of these show up in this sample.</p>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {chips.map((chip) => (
        <Chip key={chip.id} id={chip.id} label={chip.label} on={choice.chips.includes(chip.id)} onToggle={onToggle} />
      ))}
    </div>
  );
}

/** The chip groups. The checked tab shows its group, and each chip is a real checkbox. */
export function FilterChips({
  catalog,
  suggested,
  results,
  defense,
  choice,
  onToggle,
}: {
  catalog: readonly FilterChip[];
  suggested: readonly FilterChip[];
  results: readonly FilterChip[];
  defense: string;
  choice: LogFilterChoice;
  onToggle: (id: string) => void;
}) {
  const group = (id: FilterChip["group"]) => catalog.filter((chip) => chip.group === id);
  return (
    <>
      <div data-filter-panel="search">
        {results.length === 0 ? <p className="text-body text-fg-muted">Nothing matches that search.</p> : <Chips chips={results} choice={choice} onToggle={onToggle} />}
      </div>
      <div data-filter-panel="suggested">
        <Chips chips={suggested} choice={choice} onToggle={onToggle} />
      </div>
      <div data-filter-panel="splits">
        <Chips chips={group("splits")} choice={choice} onToggle={onToggle} />
      </div>
      <div data-filter-panel="stats">
        <Chips chips={group("stats")} choice={choice} onToggle={onToggle} />
      </div>
      <div data-filter-panel="ranks" className="flex flex-col gap-2">
        <p className="text-caption text-fg-muted">Points allowed to {defense} before that game. 1 is the toughest.</p>
        <Chips chips={group("ranks")} choice={choice} onToggle={onToggle} />
      </div>
    </>
  );
}

export { Chip, chipClass, picked };
