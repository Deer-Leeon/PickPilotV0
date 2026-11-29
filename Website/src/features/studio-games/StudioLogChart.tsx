"use client";

import { useState } from "react";
import type { MatchupPosition, PlayerGameLogEntry, PlayerProp, UpcomingGameContext } from "@/data/types";
import { cn } from "@/lib/cn";
import { formatAverage, formatPercent, formatShortDate } from "@/lib/format";
import { STUDIO_TRENDS, STUDIO_TREND_LABELS, studioTrend, type StudioTrend } from "@/lib/research/chart";
import { SAMPLE_WINDOWS, takeSample, type SampleWindow } from "@/lib/research/sample";
import { STAT_FAMILIES, getStatValue } from "@/lib/research/stats";
import { studioChoice, studioChoiceOn, studioDisplay } from "./StudioParts";
import { logWindow } from "./studioPlayer";

const WINDOW_LABEL: Record<SampleWindow, string> = { l5: "L5", l10: "L10", season: "Season" };
const WINDOW_TAKE: Record<SampleWindow, number | null> = { l5: 5, l10: 10, season: null };

function formatLogged(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

/** The selected prop's log, with a sample window and the stored trend overlay. */
export function StudioLogChart({
  prop,
  log,
  upcoming,
  position,
}: {
  prop: PlayerProp | null;
  log: readonly PlayerGameLogEntry[];
  upcoming: UpcomingGameContext;
  position: MatchupPosition;
}) {
  const [sampleWindow, setSampleWindow] = useState<SampleWindow>("l10");
  const [trend, setTrend] = useState<StudioTrend>("oppDef");
  if (!prop) return null;
  const values = log.map((game) => getStatValue(game, prop.stat));
  const sample = takeSample(log, sampleWindow);
  const bars = sample.map((game) => {
    const value = getStatValue(game, prop.stat);
    return { id: game.id, value, hit: value > prop.line, opponent: game.opponentAbbr, date: game.date };
  });
  if (bars.length === 0) return null;
  const peak = Math.max(prop.line, ...bars.map((bar) => bar.value), 1);
  const ratio = prop.line / peak;
  const overlay = trend === "none" ? null : studioTrend(trend, sample, log, upcoming, position);
  const lineHigh = ratio > 0.5;
  const trendLine = overlay
    ? [
        ...overlay.points.map((point, index) => `${(((index + 0.5) / overlay.points.length) * 100).toFixed(2)},${((1 - point.fraction) * 100).toFixed(2)}`),
        ...(overlay.tonight ? [`100,${((1 - overlay.tonight.fraction) * 100).toFixed(2)}`] : []),
      ].join(" ")
    : null;

  return (
    <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#131720] p-3">
      <h3 className={cn(studioDisplay, "text-[16px] leading-none font-bold text-white uppercase")}>
        {WINDOW_LABEL[sampleWindow]} game log · {STAT_FAMILIES[prop.stat].shortLabel}
      </h3>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-1">
        <div role="radiogroup" aria-label="Sample window" className="flex flex-wrap gap-1">
          {SAMPLE_WINDOWS.map((item) => {
            const summary = logWindow(values, prop.line, WINDOW_TAKE[item]);
            if (!summary) return null;
            const active = item === sampleWindow;
            const rate = summary.rate !== null ? `${formatPercent(summary.rate)} (${summary.hits}/${summary.total})` : null;
            return (
              <button key={item} type="button" role="radio" aria-checked={active} onClick={() => setSampleWindow(item)} className={cn("px-1.5 py-0.5 text-[10px] tabular-nums", active ? studioChoiceOn : cn(studioChoice, "text-zinc-300"))}>
                {WINDOW_LABEL[item]}
                {rate ? ` ${rate}` : ""}
                {` · ${formatAverage(summary.avg)}`}
              </button>
            );
          })}
        </div>
        <div role="radiogroup" aria-label="Trend line" className="flex flex-wrap items-center gap-1">
          <span className="text-[10px] tracking-wide text-zinc-500 uppercase">Trend line</span>
          {STUDIO_TRENDS.map((item) => {
            const active = item === trend;
            return (
              <button key={item} type="button" role="radio" aria-checked={active} onClick={() => setTrend(item)} className={cn("px-1.5 py-0.5 text-[10px]", active ? studioChoiceOn : cn(studioChoice, "text-zinc-300"))}>
                {STUDIO_TREND_LABELS[item]}
              </button>
            );
          })}
        </div>
      </div>
      <div className="mt-3 flex h-4 gap-1 pr-16">
        {overlay && overlay.points.length > 0
          ? overlay.points.map((point, index) => (
              <span key={bars[index]?.id ?? index} className={cn("min-w-0 flex-1 truncate text-center text-[11px] leading-4 font-semibold tabular-nums", point.favorable ? "text-emerald-300" : "text-zinc-300")}>
                {point.text}
              </span>
            ))
          : bars.map((bar) => <span key={bar.id} className="min-w-0 flex-1" />)}
      </div>
      <div className="mt-0.5 flex gap-1 pr-16">
        {bars.map((bar) => (
          <span key={bar.id} className="min-w-0 flex-1 text-center text-[12px] font-semibold text-white tabular-nums">
            {formatLogged(bar.value)}
          </span>
        ))}
      </div>
      <div className="relative mt-1 h-32 overflow-hidden">
        <div className="absolute inset-y-0 left-0 right-16">
          <span className="pointer-events-none absolute inset-x-0 z-10 border-t border-dashed border-amber-400/75" style={{ bottom: `${ratio * 100}%` }} />
          <div className="flex h-full items-end gap-1">
            {bars.map((bar) => (
              <span key={bar.id} className="flex h-full min-w-0 flex-1 items-end">
                <span className={cn("w-full rounded-sm", bar.hit ? "bg-emerald-400" : "bg-red-400/70")} style={{ height: `${Math.max(4, (bar.value / peak) * 100)}%` }} />
              </span>
            ))}
          </div>
          {trendLine ? (
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" overflow="hidden" aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 size-full">
              <polyline points={trendLine} fill="none" stroke="rgba(255,255,255,0.9)" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            </svg>
          ) : null}
          {overlay && overlay.points.length > 0 ? (
            <div className="pointer-events-none absolute inset-0 z-20 flex">
              {overlay.points.map((point, index) => (
                <span key={bars[index]?.id ?? index} className="relative min-w-0 flex-1">
                  <span className={cn("absolute left-1/2 size-1.5 -translate-x-1/2 translate-y-1/2 rounded-full", point.favorable ? "bg-emerald-300" : "bg-zinc-200")} style={{ bottom: `${point.fraction * 100}%` }} />
                </span>
              ))}
            </div>
          ) : null}
        </div>
        <div className="absolute inset-y-0 right-0 w-16">
          {overlay?.tonight ? (
            <span className={cn("absolute right-0 left-0 text-right text-[11px] leading-tight text-zinc-300", lineHigh ? "bottom-1" : "top-1")}>
              <span className="block tracking-wide uppercase">Tonight</span>
              <span className={cn("font-semibold tabular-nums", overlay.tonight.favorable ? "text-emerald-300" : "text-zinc-200")}>{overlay.tonight.caption}</span>
            </span>
          ) : null}
          <span
            className="absolute right-0 -translate-y-1/2 rounded-md border border-amber-400/40 bg-[#131720] px-1 py-0.5 text-[11px] font-semibold tracking-wide text-amber-200 tabular-nums"
            style={{ bottom: `${ratio * 100}%` }}
          >
            {formatLogged(prop.line)} LINE
          </span>
        </div>
      </div>
      <div className="mt-1 flex gap-1 pr-16">
        {bars.map((bar) => (
          <span key={bar.id} className="min-w-0 flex-1 text-center text-[10px] leading-tight text-zinc-400">
            {bar.opponent}
            <br />
            {formatShortDate(bar.date)}
          </span>
        ))}
      </div>
    </div>
  );
}
