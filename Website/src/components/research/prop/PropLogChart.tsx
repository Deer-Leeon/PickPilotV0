"use client";

import type { CSSProperties } from "react";
import { SideScroller } from "@/components/ui/SideScroller";
import type { MatchupPosition, PlayerGameLogEntry, PlayerProp, UpcomingGameContext } from "@/data/types";
import { cn } from "@/lib/cn";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { formatShortDate } from "@/lib/format";
import { studioTrend, type StudioTrend } from "@/lib/research/chart";
import { SAMPLE_WINDOW_SIZE, takeSample, type SampleWindow } from "@/lib/research/sample";
import { STAT_FAMILIES, getStatValue } from "@/lib/research/stats";
import { logHeadline, logWindow } from "@/lib/research/logHeadline";
import { ChartOverlays } from "./ChartOverlays";

const headline = "text-name font-semibold text-fg tabular-nums";

const column = "min-w-0 flex-1";

/** The narrowest a game's column gets, wide enough for its "10/24" label, with the 0.25rem gap after it. Fewer columns than fit stretch to fill. */
const COLUMN_MIN_REM = 1.875;
const GAP_REM = 0.25;

function formatLogged(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

/**
 * The selected market's log over the chosen window: a one-sentence record, the
 * bars against the line, and an optional overlay. When the games do not fit,
 * they scroll sideways and open at the newest one.
 */
export function PropLogChart({
  subject,
  prop,
  log,
  upcoming,
  position,
  window: sampleWindow,
  trend,
  onTrend,
}: {
  /** The player's name, leading the sentence. */
  subject?: string;
  prop: PlayerProp;
  log: readonly PlayerGameLogEntry[];
  upcoming: UpcomingGameContext;
  position: MatchupPosition;
  window: SampleWindow;
  trend: StudioTrend | null;
  onTrend: (trend: StudioTrend | null) => void;
}) {
  const values = log.map((game) => getStatValue(game, prop.stat));
  const summary = logWindow(values, prop.line, SAMPLE_WINDOW_SIZE[sampleWindow]);
  const sample = takeSample(log, sampleWindow);
  const bars = sample.map((game) => {
    const value = getStatValue(game, prop.stat);
    return { id: game.id, value, hit: value > prop.line, opponent: game.opponentAbbr, date: game.date };
  });
  if (bars.length === 0) {
    return (
      <div className="px-4 pt-2 pb-4">
        <h2 className={headline}>{STAT_FAMILIES[prop.stat].label} game log</h2>
        <p className="py-10 text-center text-body text-fg-muted">No completed games yet.</p>
      </div>
    );
  }
  const peak = Math.max(prop.line, ...bars.map((bar) => bar.value), 1);
  const ratio = prop.line / peak;
  const overlay = trend ? studioTrend(trend, sample, log, upcoming, position) : null;
  const overlayPoints = overlay && overlay.points.length > 0 ? overlay.points : null;
  const lineHigh = ratio > 0.5;
  const trendLine =
    overlay && overlayPoints
      ? [
          ...overlayPoints.map((point, index) => `${(((index + 0.5) / overlayPoints.length) * 100).toFixed(2)},${((1 - point.fraction) * 100).toFixed(2)}`),
          ...(overlay.tonight ? [`100,${((1 - overlay.tonight.fraction) * 100).toFixed(2)}`] : []),
        ].join(" ")
      : null;

  return (
    <div {...flashKey(standOutTargets.chart)} className="px-4 pt-2 pb-4">
      <div className="flex flex-col gap-2 @md:flex-row @md:flex-wrap @md:items-center @md:justify-between @md:gap-x-4">
        <h2 {...flashKey(standOutTargets.hitRate)} className={headline}>
          {logHeadline(summary, prop.line, prop.stat, sampleWindow, { player: subject })}
        </h2>
        <ChartOverlays trend={trend} onChange={onTrend} />
      </div>
      {/* The games scroll under a fixed line gutter; the rows share one track so their columns line up. */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto]">
        <SideScroller
          start="end"
          resetKey={`${prop.stat}/${sampleWindow}/${bars.at(-1)?.id}`}
          className={cn("grid grid-cols-[minmax(var(--track),1fr)] grid-rows-subgrid", overlayPoints ? "row-span-4" : "row-span-3")}
          style={{ "--track": `${bars.length * (COLUMN_MIN_REM + GAP_REM) - GAP_REM}rem` } as CSSProperties}
        >
          {overlayPoints ? (
            <div className="mt-4 flex h-4 gap-1">
              {overlayPoints.map((point, index) => (
                <span key={bars[index]?.id ?? index} className={cn(column, "truncate text-center text-caption font-semibold tabular-nums", point.favorable ? "text-good-fg" : "text-fg-soft")}>
                  {point.text}
                </span>
              ))}
            </div>
          ) : null}
          <div className={cn("flex gap-1", overlayPoints ? "mt-0.5" : "mt-4")}>
            {bars.map((bar) => (
              <span key={bar.id} className={cn(column, "text-center text-label font-semibold text-fg tabular-nums")}>
                {formatLogged(bar.value)}
              </span>
            ))}
          </div>
          <div className="relative mt-1 h-64 overflow-hidden @5xl:h-72">
            <span className="pointer-events-none absolute inset-x-0 z-10 border-t-2 border-dashed border-accent" style={{ bottom: `${ratio * 100}%` }} />
            <div className="flex h-full items-end gap-1">
              {bars.map((bar) => (
                <span key={bar.id} className={cn(column, "flex h-full items-end")}>
                  <span className={cn("w-full rounded-sm", bar.hit ? "bg-good" : "bg-bad/70")} style={{ height: `${Math.max(4, (bar.value / peak) * 100)}%` }} />
                </span>
              ))}
            </div>
            {trendLine ? (
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" overflow="hidden" aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 size-full">
                <polyline points={trendLine} fill="none" stroke="rgba(255,255,255,0.9)" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              </svg>
            ) : null}
            {overlayPoints ? (
              <div className="pointer-events-none absolute inset-0 z-20 flex gap-1">
                {overlayPoints.map((point, index) => (
                  <span key={bars[index]?.id ?? index} className={cn(column, "relative")}>
                    <span className={cn("absolute left-1/2 size-1.5 -translate-x-1/2 translate-y-1/2 rounded-full", point.favorable ? "bg-good-fg" : "bg-fg-soft")} style={{ bottom: `${point.fraction * 100}%` }} />
                  </span>
                ))}
              </div>
            ) : null}
          </div>
          <div className="mt-1 flex gap-1">
            {bars.map((bar) => (
              <span key={bar.id} className={cn(column, "text-center text-caption text-fg-muted")}>
                {bar.opponent}
                <br />
                {formatShortDate(bar.date)}
              </span>
            ))}
          </div>
        </SideScroller>
        <div className={cn("relative col-start-2 mt-1 w-17 @md:w-20", overlayPoints ? "row-start-3" : "row-start-2")}>
          {overlay?.tonight ? (
            <span className={cn("absolute right-0 left-0 text-right text-caption text-fg-soft", lineHigh ? "bottom-1" : "top-1")}>
              <span className="block">Tonight</span>
              <span className={cn("font-semibold tabular-nums", overlay.tonight.favorable ? "text-good-fg" : "text-fg")}>{overlay.tonight.caption}</span>
            </span>
          ) : null}
          <span
            className="absolute right-0 -translate-y-1/2 rounded-md bg-accent-soft px-1.5 py-0.5 text-caption whitespace-nowrap font-semibold text-accent-fg tabular-nums"
            style={{ bottom: `${ratio * 100}%` }}
          >
            Line {formatLogged(prop.line)}
          </span>
        </div>
      </div>
    </div>
  );
}
