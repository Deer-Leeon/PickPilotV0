"use client";

import { memo } from "react";
import type { MatchupPosition, MissedGame, PlayerGameLogEntry, UpcomingGameContext } from "@/data/types";
import { cn } from "@/lib/cn";
import { STUDIO_TRENDS, studioTrend, type StudioTrendGame, type StudioTrendPoint } from "@/lib/research/chart";
import { chartColumns } from "@/lib/research/chartTimeline";
import { applyLogFilters, cellFlags, sameSeasons, serializeLogFilters, type LogFilterChoice } from "@/lib/research/logFilters";
import { DEFAULT_SEASON, OLDER_SEASON, PRIOR_SEASON } from "@/lib/season";
import type { ChartLine } from "@/lib/research/chartMarket";
import { yesNoRate } from "@/lib/research/propWording";
import { formatStatValue, getStatValue, isYesNo } from "@/lib/research/stats";
import { LABEL_SLOT, PropLogPlot, type LogColumn, type TrendLayer } from "./PropLogPlot";

/** Every overlay this sample can draw. The checked trend radio shows one of them. */
function chartTrendLayers(
  games: readonly (StudioTrendGame & { id: string })[],
  bars: readonly { id: string }[],
  season: readonly StudioTrendGame[],
  upcoming: UpcomingGameContext,
  position: MatchupPosition,
): TrendLayer[] {
  return STUDIO_TRENDS.flatMap((id) => {
    const model = studioTrend(id, games, season, upcoming, position);
    if (!model || model.points.length === 0) return [];
    const byGame = new Map<string, StudioTrendPoint>();
    games.forEach((game, index) => {
      const point = model.points[index];
      if (point) byGame.set(game.id, point);
    });
    const points = bars.map((bar) => byGame.get(bar.id) ?? null);
    if (!points.some((point) => point)) return [];
    const line = [
      ...points.flatMap((point, index) => {
        if (!point) return [];
        return [`${(((index + 0.5) / bars.length) * 100).toFixed(2)},${((1 - point.fraction) * 100).toFixed(2)}`];
      }),
      ...(model.tonight ? [`100,${((1 - model.tonight.fraction) * 100).toFixed(2)}`] : []),
    ].join(" ");
    return [{ id, points, line, tonight: model.tonight ? { caption: model.tonight.caption, favorable: model.tonight.favorable } : null }];
  });
}

function sameChoice(a: LogFilterChoice, b: LogFilterChoice): boolean {
  return sameSeasons(a.scope, b.scope) && a.count === b.count && serializeLogFilters(a) === serializeLogFilters(b);
}

/** One sample of the chart, already drawn. The checked window radio shows it. */
export const ChartSample = memo(function ChartSample({
  sampleId,
  prop,
  log,
  priorLog,
  olderLog = [],
  missedLog,
  choice,
  upcoming,
  position,
}: {
  sampleId: string;
  prop: ChartLine;
  log: readonly PlayerGameLogEntry[];
  priorLog: readonly PlayerGameLogEntry[];
  olderLog?: readonly PlayerGameLogEntry[];
  missedLog: readonly MissedGame[];
  choice: LogFilterChoice;
  upcoming: UpcomingGameContext;
  position: MatchupPosition;
}) {
  const drawn = applyLogFilters(log, priorLog, missedLog, choice, olderLog);
  const bars = chartColumns(drawn.games, drawn.missed, "season").flatMap((column): LogColumn[] => {
    const flags = cellFlags(
      column.played ? column : { isHome: column.isHome, opponentAbbr: column.opponentAbbr, restDays: 0, teammatesOut: [] },
      !column.played,
    );
    const shared = { id: column.id, opponent: column.opponentAbbr, logoKey: column.opponentLogoKey, isHome: column.isHome, date: column.date, flags };
    if (!column.played) return [{ ...shared, played: false as const, value: 0, hit: false }];
    const value = getStatValue(column, prop.stat);
    return value === null ? [] : [{ ...shared, played: true as const, value, hit: value > prop.line }];
  });
  if (bars.length === 0) {
    return (
      <div data-window-sample={sampleId}>
        <div className="mt-4 text-center text-label font-semibold invisible" aria-hidden="true">
          0
        </div>
        <div className="mt-1 flex h-40 items-center justify-center">
          <p className="text-center text-body text-fg-muted">{drawn.empty}</p>
        </div>
        <div className={cn(LABEL_SLOT, "mt-1")} />
      </div>
    );
  }
  const playedValues = bars.flatMap((bar) => (bar.played ? [bar.value] : []));
  const peak = Math.max(prop.line, ...playedValues, 1);
  const ratio = prop.line / peak;
  const seasonLog = [
    ...(choice.scope.includes(OLDER_SEASON) ? olderLog : []),
    ...(choice.scope.includes(PRIOR_SEASON) ? priorLog : []),
    ...(choice.scope.includes(DEFAULT_SEASON) ? log : []),
  ];
  const layers = chartTrendLayers(drawn.games, bars, seasonLog, upcoming, position);
  const lineHigh = ratio > 0.5;
  const marks = isYesNo(prop.stat);
  const lineLabel = `Line ${formatStatValue(prop.line)}`;
  return (
    <div data-window-sample={sampleId}>
      {marks ? (
        <p data-yes-no-rate="" className="pt-3 text-center text-name font-semibold text-fg tabular-nums">
          {yesNoRate(playedValues.filter((value) => value > prop.line).length, playedValues.length)}
        </p>
      ) : null}
      <div className="grid grid-cols-[minmax(0,1fr)_auto]">
        <PropLogPlot marks={marks} bars={bars} peak={peak} ratio={ratio} layers={layers} resetKey={`${sampleId}/${prop.stat}/${serializeLogFilters(choice) ?? "l10"}/${bars.at(-1)?.id}`} />
        <div data-line-gutter="" className="relative col-start-2 row-start-2 mt-1 hidden w-20 @md:block">
          {layers.map((layer) =>
            layer.tonight ? (
              <span
                key={layer.id}
                data-trend-layer={layer.id}
                data-trend-show="block"
                className={cn("absolute right-0 left-0 hidden text-right text-caption text-fg-soft", lineHigh ? "bottom-1" : "top-1")}
              >
                <span className="block">Tonight</span>
                <span className={cn("font-semibold tabular-nums", layer.tonight.favorable ? "text-good-fg" : "text-fg")}>{layer.tonight.caption}</span>
              </span>
            ) : null,
          )}
          {marks ? null : (
            <span
              className="absolute right-0 -translate-y-1/2 rounded-md bg-accent-soft px-1.5 py-0.5 text-caption whitespace-nowrap font-semibold text-accent-fg tabular-nums"
              style={{ bottom: `${ratio * 100}%` }}
            >
              {lineLabel}
            </span>
          )}
        </div>
        <div className="col-start-1 mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-caption text-fg-soft @md:hidden">
          {marks ? null : (
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="w-4 border-t-2 border-dashed border-accent" />
              <span className="font-semibold text-accent-fg tabular-nums">{lineLabel}</span>
            </span>
          )}
          {layers.map((layer) =>
            layer.tonight ? (
              <span key={layer.id} data-trend-layer={layer.id} data-trend-show="inline" className="hidden">
                Tonight <span className={cn("font-semibold tabular-nums", layer.tonight.favorable ? "text-good-fg" : "text-fg")}>{layer.tonight.caption}</span>
              </span>
            ) : null,
          )}
        </div>
      </div>
    </div>
  );
}, (prev, next) =>
  prev.sampleId === next.sampleId &&
  prev.prop.stat === next.prop.stat &&
  prev.prop.line === next.prop.line &&
  prev.log === next.log &&
  prev.priorLog === next.priorLog &&
  prev.olderLog === next.olderLog &&
  prev.missedLog === next.missedLog &&
  prev.upcoming === next.upcoming &&
  prev.position === next.position &&
  sameChoice(prev.choice, next.choice),
);
