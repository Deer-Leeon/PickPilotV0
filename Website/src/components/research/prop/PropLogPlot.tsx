"use client";

import type { CSSProperties, HTMLAttributes } from "react";
import { teamLogoUrl } from "@/components/media/imageUrls";
import { TeamLogo } from "@/components/media/TeamLogo";
import { useImageStatus } from "@/components/media/useImageStatus";
import { CheckIcon } from "@/components/shell/icons";
import { SideScroller } from "@/components/ui/SideScroller";
import { cn } from "@/lib/cn";
import { formatMonthDay } from "@/lib/format";
import type { StudioTrend, StudioTrendPoint } from "@/lib/research/chart";
import type { CellFlags } from "@/lib/research/logFilters";

/** A fixed column: the logo and the date, with the bar centered in it. Narrow until the card can hold the wide one. */
const column = "w-[var(--log-col)] shrink-0";
const row = "flex w-max justify-self-center gap-0.5";
const GAP_REM = 0.125;
/** Logo, the gap, and the two date lines. The same on every window, so the card does not grow or shrink. */
export const LABEL_SLOT = "h-16 @md:h-20";

function track(games: number): string {
  return `calc(${games} * (var(--log-col) + ${GAP_REM}rem) - ${GAP_REM}rem)`;
}

function formatLogged(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

/** A minute label has to fit a phone column, so a box-score fraction is shown as a whole minute. */
function minuteLabel(text: string): string {
  const match = /^(\d+(?:\.\d+)?)m$/.exec(text);
  return match ? `${Math.round(Number(match[1]))}m` : text;
}

export interface LogColumn {
  id: string;
  opponent: string;
  logoKey: string | null;
  isHome: boolean;
  date: string;
  played: boolean;
  value: number;
  hit: boolean;
  flags: CellFlags;
}

function marked(bar: LogColumn, display: "flex" | "block"): HTMLAttributes<HTMLSpanElement> {
  return { ...bar.flags, style: { "--log-cell": display } as CSSProperties };
}

/**
 * NBA phone columns fit a three-letter abbr. A college abbr can be four letters,
 * so the phone chart draws the club logo. A missing image wraps the abbr.
 */
function ChartOpponentMark({ opponent, logoKey }: { opponent: string; logoKey: string | null }) {
  if (logoKey?.startsWith("cbb:")) return <CollegeChartMark opponent={opponent} logoKey={logoKey} />;
  return (
    <>
      <span className="relative hidden size-10 shrink-0 @md:block">
        <TeamLogo bare team={{ abbr: opponent, logoKey }} className="size-full" />
      </span>
      <span className="max-w-full text-center text-caption leading-none tracking-tighter text-fg-muted @md:hidden">{opponent}</span>
    </>
  );
}

function CollegeChartMark({ opponent, logoKey }: { opponent: string; logoKey: string | null }) {
  const src = teamLogoUrl(logoKey);
  const { ref, failed, onError } = useImageStatus(src);
  if (!src || failed) {
    return <span className="max-w-full break-all text-center text-caption leading-none tracking-tighter text-fg-muted">{opponent}</span>;
  }
  return (
    <span className="relative size-6 shrink-0 @md:size-10">
      {/* eslint-disable-next-line @next/next/no-img-element -- remote college logos; next/image adds nothing for them */}
      <img ref={ref} src={src} alt="" loading="eager" onError={onError} className="size-full object-contain" />
    </span>
  );
}

/** One overlay, already drawn. The checked radio shows it. */
export interface TrendLayer {
  id: StudioTrend;
  points: readonly (StudioTrendPoint | null)[];
  line: string;
  tonight: { caption: string; favorable: boolean } | null;
}

/** A hit or a miss on a yes or no. */
function Mark({ bar }: { bar: LogColumn }) {
  if (!bar.played) return <span className="self-center text-caption font-medium text-fg-subtle">Out</span>;
  const word = bar.hit ? "Yes" : "No";
  return (
    <span role="img" aria-label={word} title={word} data-mark={bar.hit ? "hit" : "miss"} className={cn("flex size-6 items-center justify-center rounded-full text-label font-semibold @md:size-8", bar.hit ? "bg-good text-on-good" : "bg-control text-fg-muted")}>
      {bar.hit ? <CheckIcon className="size-4" /> : <span aria-hidden="true">×</span>}
    </span>
  );
}

/** The bars, the line, and the dates. A short row stays centered in the plot. */
export function PropLogPlot({
  bars,
  peak,
  ratio,
  layers,
  resetKey,
  marks = false,
}: {
  /** A hit or a miss for each game in place of bars and a line. */
  marks?: boolean;
  bars: readonly LogColumn[];
  peak: number;
  ratio: number;
  layers: readonly TrendLayer[];
  resetKey: string;
}) {
  return (
    <SideScroller
      start="end"
      holdEnd
      resetKey={resetKey}
      className="trend-plot row-span-3 grid grid-cols-[minmax(var(--track),1fr)] grid-rows-subgrid"
      style={{ "--track": track(bars.length) } as CSSProperties}
    >
      {layers.map((layer) => (
        <div key={layer.id} data-trend-layer={layer.id} className="mt-4 hidden h-4 w-max justify-self-center gap-0.5">
          {bars.map((bar, index) => {
            const point = layer.points[index];
            return (
              <span key={bar.id} {...marked(bar, "block")} className={cn(column, "truncate text-center text-caption font-semibold tabular-nums", point?.favorable ? "text-good-fg" : "text-fg-soft")}>
                {point ? minuteLabel(point.text) : ""}
              </span>
            );
          })}
        </div>
      ))}
      <div data-bar-values="" data-mark-row={marks ? "" : undefined} className={cn(row, "mt-4")}>
        {marks ? bars.map((bar) => (
          <span key={bar.id} {...marked(bar, "flex")} className={cn(column, "flex justify-center")}>
            <Mark bar={bar} />
          </span>
        )) : bars.map((bar) => (
          <span key={bar.id} {...marked(bar, "block")} className={cn(column, "text-center font-semibold whitespace-nowrap tabular-nums", !bar.played ? "text-caption font-medium text-fg-subtle" : Number.isInteger(bar.value) ? "text-label text-fg" : "text-caption tracking-tighter text-fg @md:text-label")}>
            {bar.played ? formatLogged(bar.value) : "Out"}
          </span>
        ))}
      </div>
      <div data-mark-plot={marks ? "" : undefined} className="relative mt-1 h-40 overflow-hidden">
        {marks ? null : <span className="pointer-events-none absolute inset-x-0 z-10 border-t-2 border-dashed border-accent" style={{ bottom: `${ratio * 100}%` }} />}
        <div className={cn(row, "relative mx-auto h-full items-end")}>
          {bars.map((bar) => (
            <span key={bar.id} {...marked(bar, "flex")} className={cn(column, "flex h-full justify-center", "items-end")}>
              {marks || !bar.played || bar.value < 0 ? null : (
                <span className={cn("w-6 rounded-md", bar.hit ? "bg-good" : "bg-bad/70")} style={{ height: `${Math.max(4, (bar.value / peak) * 100)}%` }} />
              )}
            </span>
          ))}
          {layers.map((layer) =>
            layer.line ? (
              <svg
                key={layer.id}
                data-trend-layer={layer.id}
                data-trend-show="block"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                overflow="hidden"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-20 hidden size-full"
              >
                <polyline points={layer.line} fill="none" stroke="rgba(255,255,255,0.9)" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              </svg>
            ) : null,
          )}
          {layers.map((layer) => (
            <div key={layer.id} data-trend-layer={layer.id} className="pointer-events-none absolute inset-0 z-20 hidden gap-0.5">
              {bars.map((bar, index) => {
                const point = layer.points[index];
                return (
                  <span key={bar.id} {...marked(bar, "block")} className={cn(column, "relative")}>
                    {point ? (
                      <span
                        className={cn("absolute left-1/2 size-1.5 -translate-x-1/2 translate-y-1/2 rounded-full", point.favorable ? "bg-good-fg" : "bg-fg-soft")}
                        style={{ bottom: `${point.fraction * 100}%` }}
                      />
                    ) : null}
                  </span>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <div className={cn(row, "mt-1")}>
        {bars.map((bar) => {
          const place = `${bar.isHome ? "versus" : "at"} ${bar.opponent}`;
          const date = formatMonthDay(bar.date);
          const absent = bar.played ? "" : ", did not play";
          return (
            <span
              key={bar.id}
              {...marked(bar, "flex")}
              data-fit="opponent"
              aria-label={`${place}, ${date.month} ${date.day}${absent}`}
              title={bar.played ? place : `${place}, did not play`}
              className={cn(column, LABEL_SLOT, "flex flex-col items-center gap-1.5 text-center text-caption", bar.played ? "text-fg-muted" : "text-fg-subtle")}
            >
              <span aria-hidden className={cn("flex w-full min-w-0 justify-center", !bar.played && "opacity-40")}>
                <ChartOpponentMark opponent={bar.opponent} logoKey={bar.logoKey} />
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
  );
}
