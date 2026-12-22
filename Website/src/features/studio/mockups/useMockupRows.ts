"use client";

import { useMemo } from "react";
import type { MockupBench } from "@/lib/research/studio/mockupBench";
import type { MockupCbbLineups } from "@/lib/research/studio/collegeLineups";
import type { MockupUsage } from "@/lib/research/studio/mockupUsage";
import type { MockupComparison } from "@/lib/research/studio/mockupComparison";
import type { MockupInjuries } from "@/lib/research/studio/mockupInjuries";
import type { MockupLastFive } from "@/lib/research/studio/mockupLastFive";
import type { MockupLineups } from "@/lib/research/studio/mockupLineups";
import type { MockupLive } from "@/lib/research/studio/mockupLive";
import type { MockupOdds } from "@/lib/research/studio/mockupOdds";
import type { MockupRest } from "@/lib/research/studio/teamRest";
import type { MockupSplits } from "@/lib/research/studio/mockupSplits";
import type { MockupStandings } from "@/lib/research/studio/mockupStandings";
import type { MockupTop25 } from "@/lib/research/studio/mockupTop25";
import type { MockupWin } from "@/lib/research/studio/mockupWin";
import type { MockupNight } from "@/lib/research/studio/mockupNight";

function byPlayer<T extends { playerId: string }>(rows: readonly T[]): Map<string, T> {
  return new Map(rows.map((row) => [row.playerId, row]));
}

/** Each widget's row for the player on screen. */
export function useMockupRows(input: {
  rest: readonly MockupRest[];
  lines: readonly MockupWin[];
  lastFive: readonly MockupLastFive[];
  standings: readonly MockupStandings[];
  odds: readonly MockupOdds[];
  comparison: readonly MockupComparison[];
  injuries: readonly MockupInjuries[];
  lineups: readonly MockupLineups[];
  live: readonly MockupLive[];
  bench: readonly MockupBench[];
  top25: readonly MockupTop25[];
  splits: readonly MockupSplits[];
  startingFive: readonly MockupCbbLineups[];
  usage: readonly MockupUsage[];
  nights: readonly MockupNight[];
}) {
  return {
    restByPlayer: useMemo(() => byPlayer(input.rest), [input.rest]),
    lineByPlayer: useMemo(() => byPlayer(input.lines), [input.lines]),
    lastFiveByPlayer: useMemo(() => byPlayer(input.lastFive), [input.lastFive]),
    standingsByPlayer: useMemo(() => byPlayer(input.standings), [input.standings]),
    oddsByPlayer: useMemo(() => byPlayer(input.odds), [input.odds]),
    comparisonByPlayer: useMemo(() => byPlayer(input.comparison), [input.comparison]),
    injuriesByPlayer: useMemo(() => byPlayer(input.injuries), [input.injuries]),
    lineupsByPlayer: useMemo(() => byPlayer(input.lineups), [input.lineups]),
    liveByPlayer: useMemo(() => byPlayer(input.live), [input.live]),
    benchByPlayer: useMemo(() => byPlayer(input.bench), [input.bench]),
    top25ByPlayer: useMemo(() => byPlayer(input.top25), [input.top25]),
    splitsByPlayer: useMemo(() => byPlayer(input.splits), [input.splits]),
    startingFiveByPlayer: useMemo(() => byPlayer(input.startingFive), [input.startingFive]),
    usageByPlayer: useMemo(() => byPlayer(input.usage), [input.usage]),
    nightsByPlayer: useMemo(() => byPlayer(input.nights), [input.nights]),
  };
}
