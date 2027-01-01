"use client";

import { cn } from "@/lib/cn";
import { zoneShade } from "@/lib/research/zoneShade";

export const chipClass = "relative cursor-pointer rounded-full bg-control px-2.5 py-1 text-caption font-medium text-fg-soft hover:bg-control-hover active:bg-control-hover max-sm:inline-flex max-sm:h-11 max-sm:min-w-11 max-sm:items-center max-sm:justify-center";
export const picked = "has-[:checked]:!bg-selected has-[:checked]:!font-semibold has-[:checked]:!text-selected-fg";

/** One filter, a real checkbox. A ranking adds tonight's opponent rank, colored from tough to favorable. */
export function Chip({ id, label, on, rank = null, onToggle }: { id: string; label: string; on: boolean; rank?: number | null; onToggle: (id: string) => void }) {
  return (
    <label className={cn(chipClass, picked)}>
      <input type="checkbox" data-chip={id} defaultChecked={on} onClick={() => onToggle(id)} aria-label={label} className="absolute inset-0 cursor-pointer appearance-none" />
      <span className="pointer-events-none">
        {label}
        {rank !== null ? (
          <span className="ml-1 font-semibold tabular-nums" style={{ color: zoneShade(rank)?.text }}>
            #{rank}
          </span>
        ) : null}
      </span>
    </label>
  );
}
