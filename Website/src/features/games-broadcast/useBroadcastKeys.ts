"use client";

import { useEffect } from "react";
import type { Game } from "@/data/types";

/** Arrow keys and 1–9 move through the night. They do nothing while typing. */
export function useBroadcastKeys(games: readonly Game[], gameId: string | null, onSelectGame: (gameId: string) => void) {
  useEffect(() => {
    if (!gameId) return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof HTMLElement && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      if (/^[1-9]$/.test(event.key)) {
        const next = games[Number(event.key) - 1];
        if (!next) return;
        event.preventDefault();
        onSelectGame(next.id);
        return;
      }
      if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
      const index = games.findIndex((entry) => entry.id === gameId);
      if (index < 0 || games.length < 2) return;
      const step = event.key === "ArrowDown" ? 1 : -1;
      const next = games[(index + step + games.length) % games.length];
      if (!next) return;
      event.preventDefault();
      onSelectGame(next.id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [gameId, games, onSelectGame]);
}
