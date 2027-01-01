"use client";

import { cn } from "@/lib/cn";
import { walk } from "./menuKeys";
import { MultiChoiceRow, type MultiChoiceOption } from "./MultiChoiceRow";

export interface MultiChoiceGroup {
  /** The heading over these options. */
  label?: string;
  options: readonly MultiChoiceOption[];
}

export interface MultiChoiceAction {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}

/**
 * A list where any number of options can be ticked, for `ChoiceMenu`'s
 * `body`, with `MultiChoiceFooter` in its `footer`. Each tick applies at once
 * and the list stays open until Done.
 */
export function MultiChoiceList({
  label,
  groups,
  checked,
  onToggle,
  onOnly,
  roomy = false,
}: {
  label: string;
  groups: readonly MultiChoiceGroup[];
  checked: readonly string[];
  onToggle: (value: string) => void;
  onOnly?: (value: string) => void;
  roomy?: boolean;
}) {
  const all = groups.flatMap((group) => group.options);
  const first = (all.find((option) => checked.includes(option.value)) ?? all[0])?.value;
  return (
    <div className={cn("flex flex-col", roomy && "p-2")}>
      <div role="group" aria-label={label} onKeyDown={(event) => walk(event, "[data-choice]")} className={cn("flex flex-col gap-1", !roomy && "max-h-[min(26rem,calc(100dvh-14rem))] overflow-y-auto overscroll-contain")}>
        {groups.map((group, index) => (
          <div key={group.label ?? index} role={group.label ? "group" : undefined} aria-label={group.label} className="flex flex-col gap-0.5">
            {group.label ? (
              <p aria-hidden="true" className={cn("px-3 pb-1 text-caption font-semibold text-fg-muted", index === 0 ? "pt-1" : "pt-2")}>
                {group.label}
              </p>
            ) : null}
            {group.options.map((option) => (
              <MultiChoiceRow key={option.value} option={option} checked={checked.includes(option.value)} focused={option.value === first} roomy={roomy} onToggle={onToggle} onOnly={onOnly} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Done, and any shortcuts beside it, under a `MultiChoiceList`. */
export function MultiChoiceFooter({ actions = [], onDone, roomy = false }: { actions?: readonly MultiChoiceAction[]; onDone: () => void; roomy?: boolean }) {
  const height = roomy ? "min-h-11" : "h-8";
  return (
    <div className={cn("flex shrink-0 items-center gap-1.5 pt-2", roomy ? "px-4 pb-3" : "px-1.5 pb-1.5")}>
      {actions.map((action) => (
        <button
          key={action.label}
          type="button"
          disabled={action.disabled}
          onClick={action.onPress}
          className={cn("rounded-lg px-3 text-label font-medium text-fg-soft transition-colors hover:bg-control-hover hover:text-fg active:bg-control-hover disabled:opacity-50", height)}
        >
          {action.label}
        </button>
      ))}
      <button type="button" onClick={onDone} className={cn("ml-auto rounded-lg bg-selected px-4 text-label font-semibold text-selected-fg transition hover:brightness-105 active:brightness-105", height)}>
        Done
      </button>
    </div>
  );
}
