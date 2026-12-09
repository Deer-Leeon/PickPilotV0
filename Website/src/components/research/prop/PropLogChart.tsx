"use client";

import type { CSSProperties } from "react";
import { SideScroller } from "@/components/ui/SideScroller";
import type { MatchupPosition, PlayerGameLogEntry, PlayerProp, UpcomingGameContext } from "@/data/types";
import { cn } from "@/lib/cn";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { formatShortDate } from "@/lib/format";
import { studioTrend, type StudioTrend } from "@/lib/research/chart";
import { takeSample, type SampleWindow } from "@/lib/research/sample";
import { getStatValue } from "@/lib/research/stats";
import { ChartOverlays } from "./ChartOverlays";

const column = "min-w-0 flex-1";
const row = "flex gap-0.5 @md:gap-1";

/** The narrowest a game's column gets, wide enough for its "10/24" label, with the 0.25rem gap after it. Fewer columns than fit stretch to fill. */
const COLUMN_MIN_REM = 1.875;
const GAP_REM = 0.25;
/** In a card under 448px the label is the opponent alone, so ten games fit a phone without scrolling. */
const NARROW_COLUMN_MIN_REM = 1.625;
const NARROW_GAP_REM = 0.125;

function track(games: number, column: number, gap: number): string {
  return `${games * (column + gap) - gap}rem`;
}

function formatLogged(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

/**
 * The selected market's log over the chosen window: the bars against the line,
 * and an optional overlay. When the games do not fit, they scroll sideways
 * and open at the newest one.
 */
export function PropLogChart({
  prop,
  log,
  upcoming,
  position,
  window: sampleWindow,
  trend,
  onTrend,
}: {
  prop: PlayerProp;
  log: readonly PlayerGameLogEntry[];
  upcoming: UpcomingGameContext;
  position: MatchupPosition;
  window: SampleWindow;
  trend: StudioTrend | null;
  onTrend: (trend: StudioTrend | null) => void;
}) {
  const sample = takeSample(log, sampleWindow);
  const bars = sample.map((game) => {
    const value = getStatValue(game, prop.stat);
    return { id: game.id, value, hit: value > prop.line, opponent: game.opponentAbbr, date: game.date };
  });
  if (bars.length === 0) {
    return <p className="px-4 py-10 text-center text-body text-fg-muted">No completed games yet.</p>;
  }
  const peak = Math.max(prop.line, ...bars.map((bar) => bar.value), 1);
  const ratio = prop.line / peak;
  const overlay = trend ? studioTrend(trend, sample, log, upcoming, position) : null;
  const overlayPoints = overlay && overlay.points.length > 0 ? overlay.points : null;
  const lineHigh = ratio > 0.5;
  const lineLabel = `Line ${formatLogged(prop.line)}`;
  const tonight = overlay?.tonight ? (
    <span className={cn("font-semibold tabular-nums", overlay.tonight.favorable ? "text-good-fg" : "text-fg")}>{overlay.tonight.caption}</span>
  ) : null;
  const trendLine =
    overlay && overlayPoints
      ? [
          ...overlayPoints.map((point, index) => `${(((index + 0.5) / overlayPoints.length) * 100).toFixed(2)},${((1 - point.fraction) * 100).toFixed(2)}`),
          ...(overlay.tonight ? [`100,${((1 - overlay.tonight.fraction) * 100).toFixed(2)}`] : []),
        ].join(" ")
      : null;

  return (
    <div {...flashKey(standOutTargets.chart)} className="px-3 pt-3 pb-5 @md:px-5">
      <div className="flex justify-end">
        <ChartOverlays trend={trend} onChange={onTrend} />
      </div>
      {/* The games scroll under a fixed line gutter; the rows share one track so their columns line up. */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto]">
        <SideScroller
          start="end"
          resetKey={`${prop.stat}/${sampleWindow}/${bars.at(-1)?.id}`}
          className={cn(
            "grid grid-cols-[minmax(var(--track-narrow),1fr)] grid-rows-subgrid @md:grid-cols-[minmax(var(--track),1fr)]",
            overlayPoints ? "row-span-4" : "row-span-3",
          )}
          style={
            {
              "--track": track(bars.length, COLUMN_MIN_REM, GAP_REM),
              "--track-narrow": track(bars.length, NARROW_COLUMN_MIN_REM, NARROW_GAP_REM),
            } as CSSProperties
          }
        >
          {overlayPoints ? (
            <div className={cn(row, "mt-4 h-4")}>
              {overlayPoints.map((point, index) => (
                <span key={bars[index]?.id ?? index} className={cn(column, "truncate text-center text-caption font-semibold tabular-nums", point.favorable ? "text-good-fg" : "text-fg-soft")}>
                  {point.text}
                </span>
              ))}
            </div>
          ) : null}
          <div className={cn(row, overlayPoints ? "mt-0.5" : "mt-4")}>
            {bars.map((bar) => (
              <span key={bar.id} className={cn(column, "text-center text-label font-semibold text-fg tabular-nums")}>
                {formatLogged(bar.value)}
              </span>
            ))}
          </div>
          <div {...flashKey(standOutTargets.hitRate)} className="relative mt-1 h-64 overflow-hidden @5xl:h-72">
            <span className="pointer-events-none absolute inset-x-0 z-10 border-t-2 border-dashed border-accent" style={{ bottom: `${ratio * 100}%` }} />
            <div className={cn(row, "h-full items-end")}>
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
              <div className={cn(row, "pointer-events-none absolute inset-0 z-20")}>
                {overlayPoints.map((point, index) => (
                  <span key={bars[index]?.id ?? index} className={cn(column, "relative")}>
                    <span className={cn("absolute left-1/2 size-1.5 -translate-x-1/2 translate-y-1/2 rounded-full", point.favorable ? "bg-good-fg" : "bg-fg-soft")} style={{ bottom: `${point.fraction * 100}%` }} />
                  </span>
                ))}
              </div>
            ) : null}
          </div>
          <div className={cn(row, "mt-1")}>
            {bars.map((bar) => (
              <span key={bar.id} data-fit="opponent" className={cn(column, "text-center text-caption text-fg-muted")}>
                {bar.opponent}
                <span className="hidden @md:inline">
                  <br />
                  {formatShortDate(bar.date)}
                </span>
              </span>
            ))}
          </div>
        </SideScroller>
        <div className={cn("relative col-start-2 mt-1 hidden w-20 @md:block", overlayPoints ? "row-start-3" : "row-start-2")}>
          {tonight ? (
            <span className={cn("absolute right-0 left-0 text-right text-caption text-fg-soft", lineHigh ? "bottom-1" : "top-1")}>
              <span className="block">Tonight</span>
              {tonight}
            </span>
          ) : null}
          <span
            className="absolute right-0 -translate-y-1/2 rounded-md bg-accent-soft px-1.5 py-0.5 text-caption whitespace-nowrap font-semibold text-accent-fg tabular-nums"
            style={{ bottom: `${ratio * 100}%` }}
          >
            {lineLabel}
          </span>
        </div>
      </div>
      {/* A narrow card has no room beside the bars, so the line and tonight's figure are named under them. */}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-caption text-fg-soft @md:hidden">
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="w-4 border-t-2 border-dashed border-accent" />
          <span className="font-semibold text-accent-fg tabular-nums">{lineLabel}</span>
        </span>
        {tonight ? (
          <span>
            Tonight {tonight}
          </span>
        ) : null}
      </div>
    </div>
  );
}
