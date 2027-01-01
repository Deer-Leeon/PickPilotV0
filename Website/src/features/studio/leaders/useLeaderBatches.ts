"use client";

import { useCallback, useState } from "react";
import { useLocateStandOut } from "@/hooks/useLocateStandOut";
import { standOutTargets } from "@/lib/research/standOuts/targets";
import type { LeaderBoardRow } from "@/lib/research/studio/leaderBoard";
import { LEADER_BATCH, leadersThrough } from "@/lib/research/studio/studioLeaders";

/** Draws a long list of leaders a batch at a time. */
export function useLeaderBatches(rows: readonly LeaderBoardRow[], view: string) {
  const [state, setState] = useState({ view, count: LEADER_BATCH });
  if (state.view !== view) setState({ view, count: LEADER_BATCH });
  const count = state.view === view ? state.count : LEADER_BATCH;
  const more = useCallback(() => setState((now) => ({ ...now, count: now.count + LEADER_BATCH })), []);
  useLocateStandOut((targets, event) => {
    const index = rows.findIndex((row) => standOutTargets.leader(row.id) === targets[0]);
    if (index < count) return;
    event.preventDefault();
    setState({ view, count: leadersThrough(index) });
  });
  return { drawn: rows.slice(0, count), left: rows.length - count, more };
}
