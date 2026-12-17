"use client";

import { useEffect, useId, useRef } from "react";
import { cn } from "@/lib/cn";
import { formatPercent } from "@/lib/format";
import { hitRateTone } from "@/lib/research/hitRate";
import { propWindowName, type PropWindow, type PropWindowFigure } from "@/lib/research/propWindows";
import { touchClass, usePhoneLook } from "@/components/ui/phoneLook";

const TONE = { good: "text-good-fg", warn: "text-warn-fg", bad: "text-bad-fg" } as const;

/**
 * The five sample windows under the line. The chosen one is filled, and each
 * percent is the hit rate of the games that window draws. A short window
 * names itself and leaves the percent off. The checked radio shows that
 * sample, which is already drawn.
 */
export function WindowRates<T>({
  windows,
  value,
  onChange,
}: {
  windows: readonly PropWindowFigure<T>[];
  /** Null when the sample is a custom count, so no window chip is lit. */
  value: PropWindow | null;
  onChange: (window: PropWindow) => void;
}) {
  const name = useId().replace(/:/g, "");
  const root = useRef<HTMLDivElement>(null);
  const seen = useRef(value);
  useEffect(() => {
    if (Object.is(seen.current, value)) return;
    seen.current = value;
    const selected = root.current?.querySelector<HTMLInputElement>(value ? `input[data-window="${value}"]` : "input[data-window-custom]");
    if (selected && !selected.checked) selected.checked = true;
  }, [value]);
  const touch = touchClass(usePhoneLook(), "max-sm:min-h-11 max-sm:tap-target");
  return (
    <div ref={root} role="radiogroup" aria-label="Sample window" className="flex gap-1">
      <input type="radio" name={name} data-window-custom="" defaultChecked={value === null} tabIndex={-1} aria-hidden className="pointer-events-none absolute size-0 opacity-0" />
      {windows.map((figure) => (
        <label
          key={figure.window}
          className={cn(
            "relative flex min-w-0 flex-1 cursor-pointer flex-col items-center rounded-md px-1 py-1.5 hover:bg-raised active:bg-tint",
            "has-[:checked]:!bg-selected has-[:checked]:!text-selected-fg has-[:checked]:[&_span]:!text-selected-fg has-[:checked]:[&_span:first-of-type]:!font-semibold",
            touch,
          )}
        >
          <input
            type="radio"
            name={name}
            value={figure.window}
            data-window={figure.window}
            defaultChecked={figure.window === value}
            aria-label={propWindowName(figure.window, figure.rate, figure.games.length)}
            onClick={() => onChange(figure.window)}
            className="absolute inset-0 cursor-pointer appearance-none"
          />
          <span className="pointer-events-none text-caption whitespace-nowrap text-fg-muted">{figure.label}</span>
          {figure.rate !== null ? (
            <span className={cn("pointer-events-none text-label font-semibold tabular-nums", TONE[hitRateTone(figure.rate)])}>{formatPercent(figure.rate)}</span>
          ) : null}
        </label>
      ))}
    </div>
  );
}
