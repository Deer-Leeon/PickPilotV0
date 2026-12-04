"use client";

import type { ReactNode } from "react";
import { SideScroller } from "./SideScroller";
import { ToggleChip } from "./ToggleChip";

interface OptionalChoiceProps<T extends string> {
  /** Accessible name of the group. */
  label: string;
  /** The visible label in front of the chips. */
  lead: ReactNode;
  options: readonly { value: T; label: string }[];
  /** Null when none is chosen. */
  value: T | null;
  onChange: (value: T | null) => void;
}

/**
 * At most one of a few chips, or none: pressing the lit one turns it off.
 * One sideways row on a narrow container, wrapping on a wider one (`@md`).
 */
export function OptionalChoice<T extends string>({ label, lead, options, value, onChange }: OptionalChoiceProps<T>) {
  return (
    <SideScroller className="-mx-1 -my-1 min-w-0 px-1 py-1">
      <div role="group" aria-label={label} className="flex w-max items-center gap-2 @md:w-auto @md:flex-wrap">
        {lead}
        {options.map((option) => (
          <ToggleChip key={option.value} pressed={value === option.value} onChange={(on) => onChange(on ? option.value : null)}>
            {option.label}
          </ToggleChip>
        ))}
      </div>
    </SideScroller>
  );
}
