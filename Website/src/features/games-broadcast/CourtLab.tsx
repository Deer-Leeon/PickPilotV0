"use client";

import { useEffect, useState } from "react";
import { lastName } from "@/lib/format";
import type { PropCategory, PropSort, RosterSide } from "./PropRoster";
import { PropRoster } from "./PropRoster";
import type { BroadcastPropGame, BroadcastPropPlayer, CourtZoneId } from "./broadcastProps";
import { CourtCompareStage } from "./CourtCompareStage";
import { CourtDeltaPanel } from "./CourtDeltaPanel";

/** The shared roster, the half-court, and the difference between two players. */
export function CourtLab({
  league,
  games,
  roster,
  side,
  query,
  category,
  sort,
  playerA,
  playerB,
  stat,
  onQuery,
  onCategory,
  onSort,
  onSide,
  onAssignA,
  onAssignB,
  onSwap,
  onClearB,
  onChooseGame,
  onStat,
  onOpenStudio,
}: {
  league: string;
  games: readonly BroadcastPropGame[];
  roster: BroadcastPropGame | null;
  side: RosterSide;
  query: string;
  category: PropCategory;
  sort: PropSort;
  playerA: BroadcastPropPlayer | null;
  playerB: BroadcastPropPlayer | null;
  stat: "PTS" | "REB" | "AST" | "3PM" | "RA";
  onQuery: (query: string) => void;
  onCategory: (category: PropCategory) => void;
  onSort: (sort: PropSort) => void;
  onSide: (side: RosterSide) => void;
  onAssignA: (id: string) => void;
  onAssignB: (id: string) => void;
  onSwap: () => void;
  onClearB: () => void;
  onChooseGame: (gameId: string) => void;
  onStat: (stat: "PTS" | "REB" | "AST" | "3PM" | "RA") => void;
  onOpenStudio: () => void;
}) {
  const [zone, setZone] = useState<CourtZoneId | null>(null);
  const visibleIds = (roster?.players ?? []).filter((player) => side === "both" || player.teamAbbr === (side === "away" ? roster?.awayAbbr : roster?.homeAbbr)).map((player) => player.id).join("\n");
  const gameIds = games.map((game) => game.id).join("\n");

  useEffect(() => {
    const ids = visibleIds.split("\n").filter(Boolean);
    const slate = gameIds.split("\n").filter(Boolean);
    const onKey = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof HTMLElement && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable || target.tagName === "SELECT")) return;
      if (event.key !== "ArrowUp" && event.key !== "ArrowDown" && event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        const current = games.find((game) => game.players.some((player) => player.id === playerA?.id))?.id ?? "";
        const next = slate[slate.indexOf(current) + (event.key === "ArrowRight" ? 1 : -1)];
        if (next) onChooseGame(next);
        return;
      }
      const index = ids.indexOf(playerA?.id ?? "");
      const delta = event.key === "ArrowDown" ? 1 : -1;
      const next = ids[delta > 0 ? (index < 0 ? 0 : index + 1) : index <= 0 ? -1 : index - 1];
      if (next) onAssignA(next);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [visibleIds, gameIds, games, playerA?.id, onAssignA, onChooseGame]);

  return (
    <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
      <PropRoster
        league={league}
        game={roster}
        side={side}
        selectedId={playerA?.id ?? null}
        query={query}
        category={category}
        sort={sort}
        onQuery={onQuery}
        onCategory={onCategory}
        onSort={onSort}
        onSide={onSide}
        onSelect={(id) => {
          const player = roster?.players.find((entry) => entry.id === id);
          if (player && roster) onSide(player.teamAbbr === roster.homeAbbr ? "home" : "away");
          onAssignA(id);
        }}
        compareId={playerB?.id ?? null}
        onCompare={onAssignB}
        comparing={playerA && playerB ? { a: lastName(playerA.name), b: lastName(playerB.name) } : null}
        onClearCompare={onClearB}
      />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-3 p-3 lg:flex-row">
        <CourtCompareStage
          playerA={playerA}
          playerB={playerB}
          stat={stat}
          zone={zone}
          onZone={setZone}
          onStat={onStat}
        />
        <CourtDeltaPanel
          league={league}
          playerA={playerA}
          playerB={playerB}
          zone={zone}
          onZone={setZone}
          onSwap={onSwap}
          onClearB={onClearB}
          onOpenStudio={onOpenStudio}
        />
      </div>
    </div>
  );
}
