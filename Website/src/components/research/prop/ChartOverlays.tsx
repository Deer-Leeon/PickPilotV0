"use client";

import { useEffect, useId, useRef, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { SideScroller } from "@/components/ui/SideScroller";
import { Term } from "@/components/ui/Term";
import { touchClass, usePhoneLook } from "@/components/ui/phoneLook";
import { cn } from "@/lib/cn";
import { explain } from "@/lib/glossary";
import { STUDIO_TRENDS, TREND_LABELS, type StudioTrend } from "@/lib/research/chart";


function clearTrend(node: Element) {
  node.closest("[data-chart-trends]")?.querySelector<HTMLInputElement>("input[data-trend-clear]")?.click();
}

/**
 * The chart's optional overlays, one at a time. The checked radio shows that
 * line. Pressing the lit one turns it off. The line is already drawn, so the
 * chart updates without loading the page again.
 */
export function ChartOverlays({
  trend,
  onChange,
  trends = STUDIO_TRENDS,
}: {
  trend: StudioTrend | null;
  onChange: (trend: StudioTrend | null) => void;
  /** Which overlays this chart can draw. College leaves usage and opponent defense off. */
  trends?: readonly StudioTrend[];
}) {
  const OPTIONS = trends.map((value) => ({ value, label: TREND_LABELS[value] }));
  const name = useId().replace(/:/g, "");
  const root = useRef<HTMLDivElement>(null);
  const seen = useRef(trend);
  useEffect(() => {
    if (Object.is(seen.current, trend)) return;
    seen.current = trend;
    const selected = root.current?.querySelector<HTMLInputElement>(trend ? `input[data-trend="${trend}"]` : "input[data-trend-clear]");
    if (selected && !selected.checked) selected.checked = true;
  }, [trend]);
  const look = usePhoneLook();
  const room = touchClass(look, "max-sm:relative max-sm:z-10 max-sm:-my-2.5 max-sm:py-2.5");
  const chip = touchClass(look, "max-sm:tap-target");
  const remember = (event: PointerEvent<HTMLInputElement>) => {
    event.currentTarget.dataset.wasChecked = event.currentTarget.checked ? "1" : "0";
  };
  const toggleOff = (event: MouseEvent<HTMLInputElement>) => {
    if (event.currentTarget.dataset.wasChecked !== "1") return;
    const input = event.currentTarget;
    // After this click finishes, so the browser does not restore the radio.
    queueMicrotask(() => clearTrend(input));
  };
  const toggleOffKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if ((event.key !== "Enter" && event.key !== " ") || !event.currentTarget.checked) return;
    event.preventDefault();
    const input = event.currentTarget;
    queueMicrotask(() => clearTrend(input));
  };
  return (
    <SideScroller className={cn("-mx-1 -my-1 min-w-0 px-1 py-1", room)}>
      <div ref={root} role="radiogroup" aria-label="Add to chart" data-chart-trends="" className="flex w-max items-center gap-2 @md:w-auto @md:flex-wrap">
        <span className="shrink-0 text-caption font-medium text-fg-subtle">
          <Term {...explain("TREND")}>Add to chart</Term>
        </span>
        <input
          type="radio"
          name={name}
          data-trend-clear=""
          defaultChecked={trend === null}
          tabIndex={-1}
          aria-hidden
          onChange={() => onChange(null)}
          className="pointer-events-none absolute size-0 opacity-0"
        />
        {OPTIONS.map((option) => (
          <label
            key={option.value}
            className={cn(
              "relative shrink-0 cursor-pointer select-none rounded-lg bg-inset px-3 py-1.5 text-label font-medium whitespace-nowrap text-fg-muted transition hover:text-fg-soft active:bg-raised",
              "has-[:checked]:!bg-selected has-[:checked]:!font-semibold has-[:checked]:!text-selected-fg",
              chip,
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              data-trend={option.value}
              defaultChecked={trend === option.value}
              onChange={() => onChange(option.value)}
              onPointerDown={remember}
              onClick={toggleOff}
              onKeyDown={toggleOffKey}
              className="absolute inset-0 cursor-pointer appearance-none"
            />
            <span className="pointer-events-none">{option.label}</span>
          </label>
        ))}
      </div>
    </SideScroller>
  );
}
