"use client";

import { cn } from "@/lib/cn";
import type { BroadcastPropGame, BroadcastPropPlayer } from "./broadcastProps";
import { PropRosterRow } from "./PropRosterRow";

const CATEGORIES = [
  { id: "ALL", label: "ALL" },
  { id: "PTS", label: "PTS" },
  { id: "REB", label: "REB" },
  { id: "AST", label: "AST" },
  { id: "3PM", label: "3PM" },
  { id: "RA", label: "R+A" },
] as const;

export type PropCategory = (typeof CATEGORIES)[number]["id"];
export type PropSort = "slate" | "grade" | "hitRate";

const SORTS = [
  { id: "slate", label: "Slate" },
  { id: "grade", label: "Grade" },
  { id: "hitRate", label: "Hit %" },
] as const;

export type RosterSide = "both" | "away" | "home";

interface PropRosterProps {
  league: string;
  game: BroadcastPropGame | null;
  side: RosterSide;
  selectedId: string | null;
  query: string;
  category: PropCategory;
  sort: PropSort;
  onQuery: (query: string) => void;
  onCategory: (category: PropCategory) => void;
  onSort: (sort: PropSort) => void;
  onSide: (side: RosterSide) => void;
  onSelect: (playerId: string) => void;
  compareId?: string | null;
  onCompare?: (playerId: string) => void;
  comparing?: { a: string; b: string } | null;
  onClearCompare?: () => void;
}

/** Tonight's props, grouped by game. */
export function PropRoster({
  league,
  game,
  side,
  selectedId,
  query,
  category,
  sort,
  onQuery,
  onCategory,
  onSort,
  onSide,
  onSelect,
  compareId = null,
  onCompare,
  comparing = null,
  onClearCompare,
}: PropRosterProps) {
  const needle = query.trim().toLowerCase();
  return (
    <aside className="flex w-full shrink-0 flex-col border-[#1F2633] bg-[#0E1117] lg:w-80 lg:border-r">
      <div className="border-b border-[#1F2633] p-3">
        {game ? (
          <div className="mb-2 grid grid-cols-3 gap-1" role="tablist" aria-label="Team">
            {([
              { id: "away", label: game.awayAbbr },
              { id: "home", label: game.homeAbbr },
              { id: "both", label: "BOTH" },
            ] as const).map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={side === item.id}
                onClick={() => onSide(item.id)}
                className={cn(
                  "rounded-md px-2 py-1 font-mono text-[10px]",
                  side === item.id ? "bg-white/10 text-white" : "text-warm-muted hover:text-warm",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        ) : null}
        <div className="flex items-center gap-2">
          <input
            value={query}
            onChange={(event) => onQuery(event.target.value)}
            placeholder="Search"
            aria-label="Search players"
            className="min-w-0 flex-1 rounded-lg border border-[#1F2633] bg-[#0B0D10] px-3 py-1.5 text-sm text-white outline-none placeholder:text-warm-muted"
          />
          <div className="flex shrink-0 gap-1" role="radiogroup" aria-label="Sort">
            {SORTS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={sort === item.id}
                onClick={() => onSort(item.id)}
                className={cn(
                  "rounded-full px-2 py-0.5 font-mono text-[10px] transition",
                  sort === item.id ? "bg-white/10 text-white" : "text-warm-muted hover:text-warm",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-2 flex flex-wrap gap-1" role="radiogroup" aria-label="Stat category">
          {CATEGORIES.map((item) => (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={category === item.id}
              onClick={() => onCategory(item.id)}
              className={cn(
                "rounded-full px-2 py-0.5 font-mono text-[10px] transition",
                category === item.id ? "bg-amber-500/15 text-amber-100" : "text-warm-muted hover:text-warm",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {comparing && onClearCompare ? (
          <p className="flex items-center gap-2 px-3 pt-2 font-mono text-[10px] text-warm-muted">
            Comparing: {comparing.a} vs {comparing.b}
            <button type="button" aria-label="Clear comparison" onClick={onClearCompare} className="text-warm hover:text-white">×</button>
          </p>
        ) : null}
        <ul className="space-y-1 px-2 py-2">
          {game?.players.filter((player) => matches(player, needle, category) && (side === "both" || player.teamAbbr === (side === "away" ? game.awayAbbr : game.homeAbbr))).map((player) => (
            <PropRosterRow
              key={player.id}
              league={league}
              player={player}
              selected={player.id === selectedId}
              compared={player.id === compareId}
              onSelect={onSelect}
              onCompare={onCompare}
            />
          ))}
        </ul>
      </div>
    </aside>
  );
}

function matches(player: BroadcastPropPlayer, needle: string, category: PropCategory): boolean {
  if (needle && !player.name.toLowerCase().includes(needle)) return false;
  if (category === "ALL") return true;
  return player.prop?.stat === category;
}
