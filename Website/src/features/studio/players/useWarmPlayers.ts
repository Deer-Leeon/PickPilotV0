"use client";

import { useEffect } from "react";
import { topPerformers, type BoardRow } from "@/lib/research/broadcast/playerBoard";
import { queueIdlePlayers } from "./prefetchNights";

/** Once the open night is on screen, load its top performers' files so a tap on one draws at once. */
export function useWarmPlayers({ league, date, today, rows, active }: { league: string; date: string; today: string; rows: readonly BoardRow[]; active: boolean }) {
  useEffect(() => {
    if (!active) return;
    return whenIdle(() => queueIdlePlayers(topPerformers(rows).map((row) => ({ league, date, today, playerId: row.id }))));
  }, [league, date, today, rows, active]);
}

export function whenIdle(run: () => void): () => void {
  if (typeof requestIdleCallback === "function") {
    const id = requestIdleCallback(run, { timeout: 1500 });
    return () => cancelIdleCallback(id);
  }
  const id = window.setTimeout(run, 200);
  return () => window.clearTimeout(id);
}
