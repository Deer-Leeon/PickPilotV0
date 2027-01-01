"use client";

import type { ReactNode } from "react";
import { CheckIcon } from "@/components/shell/icons";
import { cn } from "@/lib/cn";

export interface MultiChoiceOption {
  value: string;
  label: string;
  /** Drawn before the label, such as a pair of logos. */
  mark?: ReactNode;
  /** The right-hand side, e.g. "6 games". */
  detail?: string;
}

/** One option that can be ticked beside others, with an optional action that keeps only this one. */
export function MultiChoiceRow({
  option,
  checked,
  focused,
  roomy,
  onToggle,
  onOnly,
}: {
  option: MultiChoiceOption;
  checked: boolean;
  /** Takes focus when the list opens. */
  focused: boolean;
  roomy: boolean;
  onToggle: (value: string) => void;
  onOnly?: (value: string) => void;
}) {
  return (
    <div className={cn("flex items-center rounded-md", checked ? "bg-active text-fg" : "text-fg-soft hover:bg-tint hover:text-fg")}>
      <button
        type="button"
        role="checkbox"
        aria-checked={checked}
        data-choice={option.value}
        data-autofocus={focused ? "" : undefined}
        onClick={() => onToggle(option.value)}
        className={cn("flex min-w-0 flex-1 items-center gap-3 rounded-md px-3 py-2 text-left outline-none focus-visible:bg-control-hover active:bg-control-hover", roomy && "min-h-12")}
      >
        <span aria-hidden="true" className={cn("flex size-4.5 shrink-0 items-center justify-center rounded", checked ? "bg-selected text-selected-fg" : "bg-control-hover")}>
          {checked ? <CheckIcon className="size-3.5" /> : null}
        </span>
        {option.mark ? (
          <span aria-hidden="true" className="flex shrink-0 items-center gap-1">
            {option.mark}
          </span>
        ) : null}
        <span className="flex min-w-0 flex-1 items-baseline justify-between gap-4">
          <span className={cn("min-w-0 text-body", checked ? "font-semibold" : "font-medium")}>{option.label}</span>
          {option.detail ? <span className="shrink-0 text-label text-fg-muted tabular-nums">{option.detail}</span> : null}
        </span>
      </button>
      {onOnly ? (
        <button
          type="button"
          aria-label={`Only ${option.label}`}
          onClick={() => onOnly(option.value)}
          className={cn(
            "mr-1.5 shrink-0 rounded-md px-2 text-caption font-semibold text-fg-muted outline-none hover:bg-control-hover hover:text-fg focus-visible:bg-control-hover active:bg-control-hover",
            roomy ? "min-h-11 min-w-11" : "h-7",
          )}
        >
          Only
        </button>
      ) : null}
    </div>
  );
}
