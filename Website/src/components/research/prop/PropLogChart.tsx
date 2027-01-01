"use client";

import { startTransition, useEffect, useRef, useState, type RefObject } from "react";
import type { MatchupPosition, MissedGame, PlayerGameLogEntry, UpcomingGameContext } from "@/data/types";
import { cn } from "@/lib/cn";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import type { ChartLine } from "@/lib/research/chartMarket";
import type { StudioTrend } from "@/lib/research/chart";
import { applyLogFilters, filteredRate, litWindow, previewChoice, serializeLogFilters, type LogFilterChoice } from "@/lib/research/logFilters";
import { PROP_WINDOWS, PROP_WINDOW_LABELS } from "@/lib/research/propWindows";
import { useStarted } from "@/hooks/useStarted";
import { reflectChoice } from "./drawerSync";
import { ChartOverlays } from "./ChartOverlays";
import { ChartSample } from "./ChartSample";
import { WindowRates } from "./WindowRates";

/** Games in a window past which its bars wait for the page to start. */
const LONG_WINDOW = 12;

/**
 * The selected market's log for the chosen sample: short bars against the line,
 * and an optional overlay. Every window is already drawn, so choosing one
 * shows that sample. A short sample stays centered. When the games do not fit,
 * they scroll sideways and open at the newest one.
 */
export function PropLogChart({
  prop,
  log,
  priorLog,
  olderLog = [],
  missedLog,
  opponentAbbr,
  upcoming,
  position,
  choice,
  onChoice,
  filtersOpen,
  onToggleFilters,
  filtersButton,
  pinFilters = false,
  trend,
  onTrend,
  trends,
}: {
  prop: ChartLine;
  log: readonly PlayerGameLogEntry[];
  /** 2025-26 games. The 25/26 shortcut draws them. */
  priorLog: readonly PlayerGameLogEntry[];
  /** 2024-25 games. Filters can add them. */
  olderLog?: readonly PlayerGameLogEntry[];
  /** Team games he missed this season. Season keeps them after the last game he played. */
  missedLog: readonly MissedGame[];
  opponentAbbr: string;
  upcoming: UpcomingGameContext;
  position: MatchupPosition;
  choice: LogFilterChoice;
  onChoice: (choice: LogFilterChoice) => void;
  filtersOpen: boolean;
  onToggleFilters: () => void;
  /** The phone chart's own Filters button. The card leaves it out when Filters is pinned. */
  filtersButton?: RefObject<HTMLButtonElement | null>;
  /** The card pins Filters to its right edge, so the chart leaves the button out. */
  pinFilters?: boolean;
  trend: StudioTrend | null;
  onTrend: (trend: StudioTrend | null) => void;
  trends?: readonly StudioTrend[];
}) {
  const lit = litWindow(choice, opponentAbbr);
  // The chart on screen updates with the click. The other windows catch up after the page has painted, so Clear all does not rebuild every copy before it can respond.
  const liveKey = `${choice.scope.join(",")}|${String(choice.count)}|${serializeLogFilters(choice) ?? ""}`;
  const [background, setBackground] = useState(choice);
  const seen = useRef(liveKey);
  useEffect(() => {
    if (seen.current === liveKey) return;
    const timer = window.setTimeout(() => {
      seen.current = liveKey;
      startTransition(() => setBackground(choice));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [liveKey, choice]);
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current || !lit || lit === "h2h") return;
    opened.current = true;
    const tonightChip = `opp:${opponentAbbr}`;
    if (choice.chips.length !== 1 || choice.chips[0] !== tonightChip) return;
    const next = previewChoice(lit, choice, opponentAbbr);
    if (serializeLogFilters(next) !== serializeLogFilters(choice)) onChoice(next);
  }, [lit, choice, opponentAbbr, onChoice]);
  const rated = (window: (typeof PROP_WINDOWS)[number]) =>
    window === lit ? choice : previewChoice(window, choice, opponentAbbr);
  const drawn = (window: (typeof PROP_WINDOWS)[number] | "custom") =>
    window === lit || window === "custom" ? choice : previewChoice(window, background, opponentAbbr);
  const shownWindows = priorLog.length === 0 ? PROP_WINDOWS.filter((window) => window !== "prior") : PROP_WINDOWS;
  const windows = shownWindows.map((window) => {
    const sample = applyLogFilters(log, priorLog, missedLog, rated(window), olderLog);
    return {
      window,
      label: PROP_WINDOW_LABELS[window],
      games: sample.games,
      hits: sample.games.length,
      total: sample.games.length,
      rate: filteredRate(sample.games, prop.stat, prop.line),
    };
  });
  // A long log is most of the page's HTML. One that is not on screen is drawn once the page has started.
  const started = useStarted();
  const samples = [
    ...shownWindows.map((window) => ({ id: window, choice: drawn(window) })),
    ...(lit === null ? [{ id: "custom" as const, choice }] : []),
  ].filter((sample) => started || sample.id === lit || sample.id === "custom" || (windows.find((entry) => entry.window === sample.id)?.total ?? 0) <= LONG_WINDOW);
  return (
    <div {...flashKey(standOutTargets.chart)} data-prop-chart="" className="pt-3 pb-5 @md:px-5">
      <div data-chart-header className="flex items-center gap-4 px-3 @md:px-0">
        <div className="min-w-0 flex-1">
          {trends && trends.length === 0 ? null : <ChartOverlays trend={trend} onChange={onTrend} trends={trends} />}
        </div>
        {pinFilters || !filtersButton ? null : (
          <button
            ref={filtersButton}
            type="button"
            aria-expanded={filtersOpen}
            onClick={onToggleFilters}
            className={cn(
              "shrink-0 rounded-md px-2 py-1 text-caption font-medium max-sm:h-11 max-sm:min-w-11",
              filtersOpen ? "bg-selected text-selected-fg" : "bg-control text-fg-soft hover:bg-control-hover active:bg-control-hover",
            )}
          >
            Filters
          </button>
        )}
      </div>
      <div className="relative">
        {samples.map((sample) => (
          <ChartSample
            key={sample.id}
            sampleId={sample.id}
            prop={prop}
            log={log}
            priorLog={priorLog}
            olderLog={olderLog}
            missedLog={missedLog}
            choice={sample.choice}
            upcoming={upcoming}
            position={position}
          />
        ))}
      </div>
      <div className="mt-4 px-3 @md:px-0">
        <WindowRates
          windows={windows}
          value={lit}
          onChange={(window) => {
            const next = previewChoice(window, choice, opponentAbbr);
            reflectChoice(next);
            onChoice(next);
          }}
        />
      </div>
    </div>
  );
}
