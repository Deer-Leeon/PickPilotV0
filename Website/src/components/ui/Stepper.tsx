"use client";

import { cn } from "@/lib/cn";
import { CONTROL_FILL } from "./Button";

const STEP = cn("flex size-9 shrink-0 items-center justify-center rounded-lg text-name font-semibold transition-colors disabled:opacity-40 max-sm:size-11", CONTROL_FILL);

/** A value between a minus and a plus. */
export function Stepper({
  label,
  value,
  lower,
  raise,
  canLower = true,
  canRaise = true,
  onStep,
}: {
  /** Names the group. */
  label: string;
  value: string;
  /** Names the minus button. */
  lower: string;
  /** Names the plus button. */
  raise: string;
  canLower?: boolean;
  canRaise?: boolean;
  onStep: (by: 1 | -1) => void;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex items-center gap-1">
      <button type="button" aria-label={lower} disabled={!canLower} onClick={() => onStep(-1)} className={STEP}>
        <span aria-hidden="true">−</span>
      </button>
      <output aria-live="polite" className="min-w-12 text-center text-name font-semibold text-fg tabular-nums">
        {value}
      </output>
      <button type="button" aria-label={raise} disabled={!canRaise} onClick={() => onStep(1)} className={STEP}>
        <span aria-hidden="true">+</span>
      </button>
    </div>
  );
}
