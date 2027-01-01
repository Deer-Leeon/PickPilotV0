"use client";

import type { ReactNode } from "react";
import { ChevronDownIcon } from "@/components/shell/icons";
import { CONTROL_FILL } from "@/components/ui/Button";
import { ChoiceMenu } from "@/components/ui/ChoiceMenu";
import type { ChoiceGroup, ChoiceOption } from "@/components/ui/ChoiceList";
import { cn } from "@/lib/cn";

export interface ColumnMenuSpec {
  /** Names the list. */
  label: string;
  /** Read before the current choice. */
  prefix: string;
  options: readonly ChoiceOption[];
  groups?: readonly ChoiceGroup[];
  value: string;
  onSelect: (value: string) => void;
  lead?: { label: string; href: string };
  /** Choosing the current option again still does something. */
  again?: boolean;
  current: ReactNode;
  align?: "start" | "end";
  menuClassName?: string;
}

/** Inside a sheet a menu opens in place of the list, so no second sheet stacks on the first. */
export interface InPlace {
  open: boolean;
  controls: string;
  onToggle: () => void;
}

const TRIGGER = cn("flex min-h-9 w-full min-w-0 items-center justify-between rounded-lg text-label font-semibold text-fg! transition-colors max-sm:min-h-11", CONTROL_FILL);

export function ColumnMenu({ spec, inPlace, name }: { spec: ColumnMenuSpec; inPlace?: InPlace; name: string }) {
  const current = (
    <>
      <span className="sr-only">{spec.prefix}: </span>
      <span className="min-w-0 text-left">{spec.current}</span>
    </>
  );
  return (
    <div data-column-menu={name} className="min-w-0">
      {inPlace ? (
        <button
          type="button"
          aria-expanded={inPlace.open}
          aria-controls={inPlace.controls}
          onClick={inPlace.onToggle}
          className={cn(TRIGGER, "gap-1.5 px-2.5 py-1.5 whitespace-nowrap", inPlace.open && "bg-control-hover!")}
        >
          {current}
          <ChevronDownIcon className={cn("size-3.5 shrink-0 text-fg-subtle transition-transform", inPlace.open && "rotate-180")} />
        </button>
      ) : (
        <ChoiceMenu label={spec.label} options={spec.options} groups={spec.groups} value={spec.value} onSelect={spec.onSelect} again={spec.again} lead={spec.lead} align={spec.align} menuClassName={spec.menuClassName} className={TRIGGER}>
          {current}
        </ChoiceMenu>
      )}
    </div>
  );
}
