"use client";

import { cn } from "@/lib/cn";
import { touchClass, usePhoneLook } from "./phoneLook";

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedControlProps<T extends string> {
  /** Accessible name for the group, e.g. "Sample window". */
  label: string;
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** "mono" for numeric or code-like labels (L5, '26-'27), "sans" for words. */
  font?: "mono" | "sans";
  size?: "sm" | "md";
  /**
   * "vertical" stacks the choices as a menu, each the full width.
   * "vertical@lg" is a row in a narrow container and the stack from its `@lg` up.
   */
  orientation?: "horizontal" | "vertical" | "vertical@lg";
  /** Drops the shaded track, so a parent can hold this control inside a larger group. */
  bare?: boolean;
  className?: string;
}

const LAYOUT = {
  horizontal: "inline-flex items-center",
  vertical: "flex flex-col items-stretch gap-0.5",
  "vertical@lg": "inline-flex items-center @lg:flex @lg:flex-col @lg:items-stretch @lg:gap-0.5",
} as const;

/** A small set of mutually exclusive choices, shown as one darker pill with the active choice filled. */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  font = "mono",
  size = "sm",
  orientation = "horizontal",
  bare = false,
  className,
}: SegmentedControlProps<T>) {
  // 36px drawn inside the 5px track; the 44px tap area stays within the track's 46px.
  const touch = touchClass(usePhoneLook(), "max-sm:min-h-9 max-sm:min-w-11 max-sm:tap-target");
  return (
    <div
      role="radiogroup"
      aria-label={label}
      aria-orientation={orientation === "vertical@lg" ? undefined : orientation}
      className={cn("shrink-0 select-none", bare ? LAYOUT[orientation] : cn("rounded-lg bg-inset p-[5px]", LAYOUT[orientation]), className)}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "whitespace-nowrap rounded-md transition",
              size === "sm" ? "px-2.5 py-1 text-label" : "px-3 py-1.5 text-xs",
              touch,
              font === "mono" ? "font-mono" : "font-medium",
              orientation === "vertical" && "text-left",
              orientation === "vertical@lg" && "@lg:text-left",
              active ? "bg-selected font-semibold text-selected-fg shadow-sm" : "text-fg-muted hover:text-fg-soft active:bg-tint",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
