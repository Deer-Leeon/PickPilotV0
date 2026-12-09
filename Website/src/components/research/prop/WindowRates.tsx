"use client";

import { cn } from "@/lib/cn";
import { formatPercent } from "@/lib/format";
import { hitRateTone } from "@/lib/research/hitRate";
import { propWindowName, type PropWindow, type PropWindowFigure } from "@/lib/research/propWindows";
import { touchClass, usePhoneLook } from "@/components/ui/phoneLook";

const TONE = { good: "text-good-fg", warn: "text-warn-fg", bad: "text-bad-fg" } as const;

/**
 * The five sample windows under the line. The chosen one is filled, and each
 * percent is the hit rate of the games that window draws. A short window
 * names itself and leaves the percent off.
 */
export function WindowRates<T>({
  windows,
  value,
  onChange,
}: {
  windows: readonly PropWindowFigure<T>[];
  value: PropWindow;
  onChange: (window: PropWindow) => void;
}) {
  const touch = touchClass(usePhoneLook(), "max-sm:min-h-11 max-sm:tap-target");
  return (
    <div role="radiogroup" aria-label="Sample window" className="flex gap-1">
      {windows.map((figure) => {
        const selected = figure.window === value;
        return (
          <button
            key={figure.window}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={propWindowName(figure.window, figure.rate, figure.games.length)}
            onClick={() => onChange(figure.window)}
            className={cn(
              "flex min-w-0 flex-1 flex-col items-center rounded-md px-1 py-1.5",
              touch,
              selected ? "bg-selected text-selected-fg" : "hover:bg-raised active:bg-tint",
            )}
          >
            <span className={cn("text-caption whitespace-nowrap", selected ? "font-semibold" : "text-fg-muted")}>{figure.label}</span>
            {figure.rate !== null ? (
              <span className={cn("text-label font-semibold tabular-nums", selected ? "text-selected-fg" : TONE[hitRateTone(figure.rate)])}>
                {formatPercent(figure.rate)}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
