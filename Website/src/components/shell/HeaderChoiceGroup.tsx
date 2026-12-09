import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * One labelled set of choices in the top bar. The shade holds the name and
 * the choices together, so two groups beside each other stay distinct.
 */
export function HeaderChoiceGroup({ label, labelClassName, children }: { label: string; labelClassName?: string; children: ReactNode }) {
  return (
    <div className="flex shrink-0 items-center rounded-full bg-card py-1 pr-1 pl-3">
      <span className={cn("pr-2 text-caption font-medium text-fg-subtle", labelClassName)}>{label}</span>
      {children}
    </div>
  );
}

/** A pair of choices in one pill, with no name beside it. Shorter than the labelled groups. */
export function HeaderPillGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex h-7 shrink-0 items-center rounded-full bg-raised p-0.5">
      {children}
    </div>
  );
}

/**
 * The choice inside a header pill group. The selected one is filled; the other sits in the track.
 * On a phone the type and padding shrink so both groups fit at 360px, and the area that answers a
 * tap grows past the 28px pill to 44px, inside the 56px bar.
 */
export function headerPillClass(selected: boolean): string {
  return cn(
    "tap-target inline-flex h-full items-center rounded-full px-2 text-header font-semibold whitespace-nowrap transition-colors sm:px-2.5 sm:text-label",
    selected ? "bg-selected text-selected-fg" : "text-fg-soft hover:text-fg active:bg-tint",
  );
}
