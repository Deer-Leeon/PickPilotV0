"use client";

import type { CSSProperties } from "react";
import { TeamLogo } from "@/components/media/TeamLogo";
import { SideScroller } from "@/components/ui/SideScroller";
import type { MatchupPosition, MissedGame, PlayerGameLogEntry, PlayerProp, UpcomingGameContext } from "@/data/types";
import { cn } from "@/lib/cn";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { formatMonthDay } from "@/lib/format";
import { studioTrend, type StudioTrend, type StudioTrendPoint } from "@/lib/research/chart";
import { chartColumns } from "@/lib/research/chartTimeline";
import { propWindowGames, propWindows, type PropWindow } from "@/lib/research/propWindows";
import { getStatValue } from "@/lib/research/stats";
import { ChartOverlays } from "./ChartOverlays";
import { WindowRates } from "./WindowRates";

const column = "min-w-0 flex-1";
const row = "flex gap-0.5 @md:gap-1";

/**
 * The narrowest a game's column gets once the card is wide enough to scroll.
 * Wide enough for the fixed logo and the stacked month. Fewer columns than
 * fit stretch, and the logo stays the same size either way.
 */
const COLUMN_MIN_REM = 3.125;
/** Logo, the gap, and the two date lines. The same on every window, so the card does not grow or shrink. */
const LABEL_SLOT = "h-16 @md:h-20";
const GAP_REM = 0.25;
/** In a card under 448px the label is the opponent alone. Eleven columns, a last 10 plus one missed night, fit a phone without scrolling. */
const NARROW_COLUMN_MIN_REM = 1.6;
const NARROW_GAP_REM = 0.125;

function track(games: number, column: number, gap: number): string {
  return `${games * (column + gap) - gap}rem`;
}

function formatLogged(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

/** A minute label has to fit a phone column, so a box-score fraction is shown as a whole minute. */
function minuteLabel(text: string): string {
  const match = /^(\d+(?:\.\d+)?)m$/.exec(text);
  return match ? `${Math.round(Number(match[1]))}m` : text;
}

/**
 * The selected market's log over the chosen window: the bars against the line,
 * and an optional overlay. When the games do not fit, they scroll sideways
 * and open at the newest one. The hit rates sit under the logos.
 */
export function PropLogChart({
  prop,
  log,
  missedLog,
  opponentAbbr,
  upcoming,
  position,
  window: sampleWindow,
  onWindow,
  trend,
  onTrend,
}: {
  prop: PlayerProp;
  log: readonly PlayerGameLogEntry[];
  /** Team games he missed. Season keeps them after the last game he played. */
  missedLog: readonly MissedGame[];
  opponentAbbr: string;
  upcoming: UpcomingGameContext;
  position: MatchupPosition;
  window: PropWindow;
  onWindow: (window: PropWindow) => void;
  trend: StudioTrend | null;
  onTrend: (trend: StudioTrend | null) => void;
}) {
  const windows = propWindows(log, opponentAbbr, prop.stat, prop.line);
  const sample = propWindowGames(log, opponentAbbr, sampleWindow);
  const missed = sampleWindow === "h2h" ? missedLog.filter((game) => game.opponentAbbr === opponentAbbr) : missedLog;
  const bars = chartColumns(sample, missed, sampleWindow).map((column) => {
    const shared = { id: column.id, opponent: column.opponentAbbr, logoKey: column.opponentLogoKey, isHome: column.isHome, date: column.date };
    if (!column.played) return { ...shared, played: false as const };
    const value = getStatValue(column, prop.stat);
    return { ...shared, played: true as const, value, hit: value > prop.line };
  });
  const rates = (
    <div className="col-start-1 mt-6 @md:mt-8">
      <WindowRates windows={windows} value={sampleWindow} onChange={onWindow} />
    </div>
  );
  if (bars.length === 0) {
    return (
      <div className="px-3 pt-3 pb-5 @md:px-5">
        <div className="flex justify-end">
          <ChartOverlays trend={trend} onChange={onTrend} />
        </div>
        <div className="mt-4 text-center text-label font-semibold invisible" aria-hidden="true">
          0
        </div>
        <div className="mt-1 flex h-64 items-center justify-center @5xl:h-72">
          <p className="text-center text-body text-fg-muted">No completed games yet.</p>
        </div>
        <div className={cn(LABEL_SLOT, "mt-1")} />
        {rates}
      </div>
    );
  }
  const playedValues = bars.flatMap((bar) => (bar.played ? [bar.value] : []));
  const peak = Math.max(prop.line, ...playedValues, 1);
  const ratio = prop.line / peak;
  const overlay = trend ? studioTrend(trend, sample, log, upcoming, position) : null;
  const overlayPoints = overlay && overlay.points.length > 0 ? overlay.points : null;
  const pointFor = new Map<string, StudioTrendPoint>();
  if (overlayPoints) {
    sample.forEach((game, index) => {
      const point = overlayPoints[index];
      if (point) pointFor.set(game.id, point);
    });
  }
  const lineHigh = ratio > 0.5;
  const lineLabel = `Line ${formatLogged(prop.line)}`;
  const tonight = overlay?.tonight ? (
    <span className={cn("font-semibold tabular-nums", overlay.tonight.favorable ? "text-good-fg" : "text-fg")}>{overlay.tonight.caption}</span>
  ) : null;
  const trendLine =
    overlay && overlayPoints
      ? [
          ...bars.flatMap((bar, index) => {
            const point = pointFor.get(bar.id);
            if (!point) return [];
            return [`${(((index + 0.5) / bars.length) * 100).toFixed(2)},${((1 - point.fraction) * 100).toFixed(2)}`];
          }),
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
              {bars.map((bar) => {
                const point = pointFor.get(bar.id);
                return (
                  <span key={bar.id} className={cn(column, "truncate text-center text-caption font-semibold tabular-nums", point?.favorable ? "text-good-fg" : "text-fg-soft")}>
                    {point ? minuteLabel(point.text) : ""}
                  </span>
                );
              })}
            </div>
          ) : null}
          <div className={cn(row, overlayPoints ? "mt-0.5" : "mt-4")}>
            {bars.map((bar) => (
              <span key={bar.id} className={cn(column, "text-center text-label font-semibold tabular-nums", bar.played ? "text-fg" : "text-caption font-medium text-fg-subtle")}>
                {bar.played ? formatLogged(bar.value) : "Out"}
              </span>
            ))}
          </div>
          <div {...flashKey(standOutTargets.hitRate)} className="relative mt-1 h-64 overflow-hidden @5xl:h-72">
            <span className="pointer-events-none absolute inset-x-0 z-10 border-t-2 border-dashed border-accent" style={{ bottom: `${ratio * 100}%` }} />
            <div className={cn(row, "h-full items-end")}>
              {bars.map((bar) => (
                <span key={bar.id} className={cn(column, "flex h-full items-end")}>
                  {bar.played ? <span className={cn("w-full rounded-sm", bar.hit ? "bg-good" : "bg-bad/70")} style={{ height: `${Math.max(4, (bar.value / peak) * 100)}%` }} /> : null}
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
                {bars.map((bar) => {
                  const point = pointFor.get(bar.id);
                  return (
                    <span key={bar.id} className={cn(column, "relative")}>
                      {point ? <span className={cn("absolute left-1/2 size-1.5 -translate-x-1/2 translate-y-1/2 rounded-full", point.favorable ? "bg-good-fg" : "bg-fg-soft")} style={{ bottom: `${point.fraction * 100}%` }} /> : null}
                    </span>
                  );
                })}
              </div>
            ) : null}
          </div>
          <div className={cn(row, "mt-1")}>
            {bars.map((bar) => {
              const place = `${bar.isHome ? "versus" : "at"} ${bar.opponent}`;
              const date = formatMonthDay(bar.date);
              const absent = bar.played ? "" : ", did not play";
              return (
                <span
                  key={bar.id}
                  data-fit="opponent"
                  aria-label={`${place}, ${date.month} ${date.day}${absent}`}
                  title={bar.played ? place : `${place}, did not play`}
                  className={cn(column, LABEL_SLOT, "flex flex-col items-center gap-1.5 text-center text-caption", bar.played ? "text-fg-muted" : "text-fg-subtle")}
                >
                  <span aria-hidden className={cn("flex w-full min-w-0 justify-center", !bar.played && "opacity-40")}>
                    {/* The letters are the mark until a logo exists, and they stay inside the column. Wider cards keep one logo size. */}
                    <span className="relative hidden size-12 shrink-0 @md:block">
                      <TeamLogo bare team={{ abbr: bar.opponent, logoKey: bar.logoKey }} className="size-full" />
                    </span>
                    <span className="max-w-full text-center text-caption leading-none tracking-tighter text-fg-muted @md:hidden">{bar.opponent}</span>
                  </span>
                  <span aria-hidden className="flex w-full min-w-0 flex-col items-center gap-px leading-none tracking-tighter">
                    <span>{date.month}</span>
                    <span className="tabular-nums">{date.day}</span>
                  </span>
                </span>
              );
            })}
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
        {/* A narrow card has no room beside the bars, so the line and tonight's figure are named under them. */}
        <div className="col-start-1 mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-caption text-fg-soft @md:hidden">
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="w-4 border-t-2 border-dashed border-accent" />
            <span className="font-semibold text-accent-fg tabular-nums">{lineLabel}</span>
          </span>
          {tonight ? <span>Tonight {tonight}</span> : null}
        </div>
        {rates}
      </div>
    </div>
  );
}
