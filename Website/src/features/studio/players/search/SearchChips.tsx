"use client";

import { cn } from "@/lib/cn";
import type { QueryChip } from "@/lib/search/parseQuery";

/** The parts of the query the search understood. Pressing one takes it out. */
export function SearchChips({ chips, onRemove, className = "px-1 pb-2" }: { chips: readonly QueryChip[]; onRemove: (without: string) => void; className?: string }) {
  if (chips.length === 0) return null;
  return (
    <ul role="list" aria-label="Understood" className={cn("flex flex-wrap gap-1.5", className)}>
      {chips.map((chip) => (
        <li key={chip.kind}>
          <button
            type="button"
            aria-label={`Remove ${chip.label}`}
            onClick={() => onRemove(chip.without)}
            className="flex min-h-7 items-center gap-1.5 rounded-full bg-accent-soft px-2.5 text-caption font-semibold text-accent-fg transition-colors hover:bg-active active:bg-active max-sm:min-h-11 max-sm:min-w-11 max-sm:px-3.5"
          >
            {chip.label}
            <span aria-hidden="true" className="text-body leading-none">
              ×
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
