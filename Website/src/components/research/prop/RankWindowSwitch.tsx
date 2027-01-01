"use client";

import { useId } from "react";
import { cn } from "@/lib/cn";
import { RANK_WINDOWS, type RankWindow } from "@/lib/research/oppFilterRanks";
import { rankWindowOf, type LogFilterChoice } from "@/lib/research/logFilters";
import { chipClass, picked } from "./FilterChips";

const LABELS: Record<RankWindow, string> = { all: "All", l5: "L5", l10: "L10", l15: "L15" };

/** All, L5, L10 and L15 for the ranking chips. All is the default. */
export function RankWindowSwitch({
  choice,
  onChange,
}: {
  choice: LogFilterChoice;
  onChange: (window: RankWindow) => void;
}) {
  const name = useId().replace(/:/g, "");
  const window = rankWindowOf(choice);
  return (
    <fieldset className="flex flex-wrap items-center gap-1.5">
      <legend className="mb-1.5 w-full text-caption font-medium text-fg-muted">Ranking window</legend>
      {RANK_WINDOWS.map((item) => (
        <label key={item} className={cn(chipClass, picked)}>
          <input
            type="radio"
            name={name}
            data-rank-window={item}
            defaultChecked={item === window}
            onClick={() => onChange(item)}
            onChange={() => onChange(item)}
            aria-label={item === "all" ? "All earlier games" : `Last ${item.slice(1)} games`}
            className="absolute inset-0 cursor-pointer appearance-none"
          />
          <span className="pointer-events-none">{LABELS[item]}</span>
        </label>
      ))}
    </fieldset>
  );
}
