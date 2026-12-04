"use client";

import { useRef, useState, type CSSProperties } from "react";
import { SideScroller } from "@/components/ui/SideScroller";
import type { StatId, UpcomingGameContext } from "@/data/types";
import { cn } from "@/lib/cn";
import { formatShortDate } from "@/lib/format";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { STAT_FAMILIES } from "@/lib/research/stats";
import type { ChartModel } from "@/lib/research/view";
import { BarTooltip, barLabel, venue } from "./BarTooltip";
import { TrendOverlay } from "./TrendOverlay";

interface HitRatePlotProps {
  stat: StatId;
  line: number;
  chart: ChartModel;
  upcoming: UpcomingGameContext;
}

/** Height of tonight's placeholder bar, as a fraction of the plot. */
const UPCOMING_BAR = 0.72;
/** Column width on a narrow card (below `@lg`), roomy enough to tap a bar. */
const NARROW_COLUMN_REM = 2.75;
/** The narrowest column that still fits its date (`10/22`) beside its neighbours, from `@lg`. A narrower chart scrolls. */
const MIN_COLUMN_REM = 2.25;

/**
 * The bars against the dashed prop line, tonight's placeholder, the axes and
 * the date row, with an optional trend line on the right-hand axis. A sample
 * too long for the card scrolls sideways and opens on the newest games and
 * tonight. The plot sits on the card: a darker well would read as a hole cut
 * out of it. Sits in a card marked `@container`.
 */
export function HitRatePlot({ stat, line, chart, upcoming }: HitRatePlotProps) {
  const [active, setActive] = useState<{ index: number; left: number } | null>(null);
  const plotBox = useRef<HTMLDivElement>(null);
  const { bars, axisMax } = chart;
  const columns = bars.length + 1;
  const widths = {
    "--narrow-width": `${columns * NARROW_COLUMN_REM}rem`,
    "--wide-width": `${columns * MIN_COLUMN_REM}rem`,
  } as CSSProperties;
  const games = [stat, ...bars.map((bar) => bar.game.id)].join(",");
  const activeBar = active ? bars[active.index] : undefined;
  const isYesNo = stat === "DD";

  // Gutters either side of the plot: the left axis, and the right axis when the trend line is on.
  const plotInset = chart.trend ? "left-9 right-14" : "left-9 right-3";
  const tipLeft = active ? `clamp(8rem, ${active.left}px, calc(100% - 8rem))` : undefined;
  const show = (index: number, bar: HTMLElement) => {
    const box = plotBox.current?.getBoundingClientRect();
    const rect = bar.getBoundingClientRect();
    setActive({ index, left: box ? rect.left + rect.width / 2 - box.left : 0 });
  };

  return (
    <div ref={plotBox} className="relative h-64 select-none">
      {/* Left axis: the stat */}
      {isYesNo ? null : (
        <div aria-hidden="true" className="absolute bottom-9 left-2 top-6 flex flex-col justify-between font-mono text-caption text-fg-subtle">
          <span>{axisMax}</span>
          <span>{Math.round(axisMax / 2)}</span>
          <span>0</span>
        </div>
      )}

      {/* Right axis: the trend metric */}
      {chart.trend ? (
        <div aria-hidden="true" className="absolute bottom-9 right-2 top-6 flex flex-col justify-between text-right font-mono text-caption text-fg-muted">
          <span className={chart.trend.scale.isRank ? "text-good-fg/80" : undefined}>{chart.trend.scale.axis[0]}</span>
          <span>{chart.trend.scale.axis[1]}</span>
          <span className={chart.trend.scale.isRank ? "text-bad-fg/80" : undefined}>{chart.trend.scale.axis[2]}</span>
        </div>
      ) : null}

      <SideScroller start="end" holdEnd resetKey={games} className={cn("absolute inset-y-0", plotInset)}>
        <div className="relative h-full min-w-(--narrow-width) @lg:min-w-(--wide-width)" style={widths}>
          {/* Plot: bars, prop line and trend line share this box, so heights line up exactly. */}
          <div className="absolute inset-x-0 bottom-9 top-6">
            <div className="pointer-events-none absolute inset-x-0 z-20 border-t border-dashed border-fg/80" style={{ bottom: `${chart.lineFraction * 100}%` }}>
              <span className="absolute -top-5 left-0 rounded bg-highlight px-1.5 py-0.5 font-mono text-caption font-bold leading-none text-highlight-fg shadow">
                {isYesNo ? "DD" : line}
              </span>
            </div>

            <div className="relative z-10 flex h-full">
              {bars.map((bar, index) => (
                <div key={bar.game.id} className="flex h-full min-w-0 flex-1 items-end justify-center px-1">
                  <button
                    type="button"
                    aria-label={`${formatShortDate(bar.game.date)} ${venue(bar.game.isHome)} ${bar.game.opponentAbbr}: ${barLabel(bar, stat)} ${STAT_FAMILIES[stat].shortLabel}, ${bar.hit ? "hit" : "miss"}`}
                    onMouseEnter={(event) => show(index, event.currentTarget)}
                    onMouseLeave={() => setActive(null)}
                    onFocus={(event) => show(index, event.currentTarget)}
                    onBlur={() => setActive(null)}
                    onClick={(event) => show(index, event.currentTarget)}
                    style={{ height: `${bar.fraction * 100}%` }}
                    className={cn(
                      "flex w-full max-w-11 flex-col items-center justify-end rounded-t-lg pb-1.5 shadow transition-colors",
                      bar.hit ? "bg-good/90 hover:bg-good-fg" : "bg-bad/85 hover:bg-bad-fg",
                    )}
                  >
                    <span className="font-mono text-label font-bold text-fg drop-shadow">{barLabel(bar, stat)}</span>
                  </button>
                </div>
              ))}
              <div className="flex h-full min-w-0 flex-1 items-end justify-center px-1" {...flashKey(standOutTargets.tonight)}>
                <div
                  style={{ height: `${UPCOMING_BAR * 100}%` }}
                  className="flex w-full max-w-11 flex-col items-center justify-end rounded-t-lg border border-dashed border-good/40 bg-good/[0.06] pb-2"
                >
                  <span className="font-mono text-caption font-bold text-good-fg">Tonight</span>
                </div>
              </div>
            </div>

            {chart.trend ? <TrendOverlay trend={chart.trend} columns={columns} /> : null}
          </div>

          {/* Opponent and date under each bar */}
          <div className="absolute inset-x-0 bottom-1 flex h-7">
            {bars.map((bar) => (
              <div key={bar.game.id} className="min-w-0 flex-1 text-center font-mono leading-tight">
                <div className="text-caption font-medium text-fg-soft">{bar.game.opponentAbbr}</div>
                <div className="text-caption text-fg-subtle">{formatShortDate(bar.game.date)}</div>
              </div>
            ))}
            <div className="min-w-0 flex-1 text-center font-mono leading-tight">
              <div className="text-caption font-bold text-good-fg">{upcoming.opponentAbbr}</div>
              <div className="text-caption text-fg-subtle">{formatShortDate(upcoming.date)}</div>
            </div>
          </div>
        </div>
      </SideScroller>

      {activeBar ? <BarTooltip bar={activeBar} stat={stat} style={{ "--tip-left": tipLeft } as CSSProperties} /> : null}
    </div>
  );
}
