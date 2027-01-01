"use client";

import { useEffect, useRef } from "react";
import type { Game } from "@/data/types";
import type { LiveMatchup } from "@/data/repository";
import { dataRoutes } from "@/lib/routes";

/** How often an open live Matchup asks for the newest published tape. */
export const LIVE_MATCHUP_POLL_MS = 500;

function scoreOf(value: number | null | undefined): number | null {
  return typeof value === "number" ? value : null;
}

/** Write the published night scores and statuses onto the games already on the page. */
export function applyLiveNight(games: readonly Game[], night: LiveMatchup["games"]): Game[] {
  const byId = new Map(night.map((game) => [game.id, game]));
  let changed = false;
  const next = games.map((game) => {
    const update = byId.get(game.id);
    if (!update) return game;
    const awayScore = scoreOf(update.awayScore);
    const homeScore = scoreOf(update.homeScore);
    if (game.status === update.status && scoreOf(game.away.score) === awayScore && scoreOf(game.home.score) === homeScore) return game;
    changed = true;
    return { ...game, status: update.status, away: { ...game.away, score: awayScore }, home: { ...game.home, score: homeScore } };
  });
  return changed ? next : (games as Game[]);
}

async function readLiveMatchup(date: string, gameId: string): Promise<LiveMatchup | null> {
  try {
    const response = await fetch(dataRoutes.liveMatchup(date, gameId), { cache: "no-store" });
    if (!response.ok) return null;
    return (await response.json()) as LiveMatchup;
  } catch {
    return null;
  }
}

/**
 * While the opened NBA game is scheduled or live, ask for the published night
 * twice a second, so tip is seen as soon as it is saved. A failed look leaves
 * the last tape on screen. Polling stops when the game is final.
 */
export function useLiveMatchup({
  enabled,
  date,
  gameId,
  onUpdate,
}: {
  enabled: boolean;
  date: string;
  gameId: string;
  onUpdate: (payload: LiveMatchup) => void;
}) {
  const update = useRef(onUpdate);
  useEffect(() => {
    update.current = onUpdate;
  }, [onUpdate]);

  useEffect(() => {
    if (!enabled) return;
    let stopped = false;
    let asking = false;

    let last = "";
    const check = async () => {
      if (stopped || asking || document.visibilityState !== "visible") return;
      asking = true;
      const payload = await readLiveMatchup(date, gameId).finally(() => {
        asking = false;
      });
      if (stopped || !payload) return;
      const stamp = JSON.stringify(payload);
      if (stamp === last) return;
      last = stamp;
      update.current(payload);
    };

    void check();
    const timer = setInterval(() => void check(), LIVE_MATCHUP_POLL_MS);
    const ask = () => void check();
    document.addEventListener("visibilitychange", ask);
    window.addEventListener("focus", ask);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", ask);
      window.removeEventListener("focus", ask);
    };
  }, [date, enabled, gameId]);
}
