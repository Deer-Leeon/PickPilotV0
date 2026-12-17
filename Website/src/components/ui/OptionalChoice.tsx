"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { touchClass, usePhoneLook } from "./phoneLook";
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
  /** The address for that chip, or none when the lit one turns off. */
  hrefFor?: (value: T | null) => string;
}

/**
 * At most one of a few chips, or none: pressing the lit one turns it off.
 * One sideways row on a narrow container, wrapping on a wider one (`@md`).
 */
export function OptionalChoice<T extends string>({ label, lead, options, value, onChange, hrefFor }: OptionalChoiceProps<T>) {
  // A clipping row: the 44px tap areas need the extra height, or the row scrolls up and down. Its fade
  // mask makes it a stacking context, so the row itself sits above whatever follows into that height.
  const look = usePhoneLook();
  const room = touchClass(look, "max-sm:relative max-sm:z-10 max-sm:-my-2.5 max-sm:py-2.5");
  const chip = touchClass(look, "max-sm:tap-target");
  return (
    <SideScroller className={cn("-mx-1 -my-1 min-w-0 px-1 py-1", room)}>
      <div role="group" aria-label={label} className="flex w-max items-center gap-2 @md:w-auto @md:flex-wrap">
        {lead}
        {options.map((option) => (
          <ToggleChip
            key={option.value}
            pressed={value === option.value}
            href={hrefFor?.(value === option.value ? null : option.value)}
            onChange={(on) => onChange(on ? option.value : null)}
            className={chip}
          >
            {option.label}
          </ToggleChip>
        ))}
      </div>
    </SideScroller>
  );
}
