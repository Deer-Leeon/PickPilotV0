"use client";

import { useEffect, useId, useRef } from "react";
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
  /**
   * Ties this switch to the blocks marked `data-sample-for` with the same name.
   * The browser shows that block as soon as the radio checks, before the page's scripts attach.
   */
  scope?: string;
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
  scope,
  className,
}: SegmentedControlProps<T>) {
  const group = useId();
  const root = useRef<HTMLDivElement>(null);
  // 36px drawn inside the 5px track; the 44px tap area stays within the track's 46px.
  const touch = touchClass(usePhoneLook(), "max-sm:min-h-9 max-sm:min-w-11 max-sm:tap-target");
  // Back and a shared link move the check. A click has already moved it.
  useEffect(() => {
    const input = root.current?.querySelector<HTMLInputElement>(`input[value="${CSS.escape(value)}"]`);
    if (input && !input.checked) input.checked = true;
  }, [value]);
  return (
    <div
      ref={root}
      role="radiogroup"
      aria-label={label}
      aria-orientation={orientation === "vertical@lg" ? undefined : orientation}
      className={cn("shrink-0 select-none", bare ? LAYOUT[orientation] : cn("rounded-lg bg-inset p-[5px]", LAYOUT[orientation]), className)}
    >
      {options.map((option) => (
        <label
          key={option.value}
          className={cn(
            "relative whitespace-nowrap rounded-md transition",
            size === "sm" ? "px-2.5 py-1 text-label" : "px-3 py-1.5 text-label",
            touch,
            font === "mono" ? "font-mono" : "font-medium",
            orientation === "vertical" && "text-left",
            orientation === "vertical@lg" && "@lg:text-left",
            "text-fg-muted hover:text-fg-soft active:bg-tint",
            "has-[:checked]:!bg-selected has-[:checked]:!font-semibold has-[:checked]:!text-selected-fg has-[:checked]:shadow-sm",
          )}
        >
          <input
            type="radio"
            name={group}
            value={option.value}
            defaultChecked={option.value === value}
            data-sample-pick=""
            data-sample-root={scope}
            onChange={() => onChange(option.value)}
            className="absolute inset-0 cursor-pointer appearance-none"
          />
          <span className="pointer-events-none">{option.label}</span>
        </label>
      ))}
    </div>
  );
}
