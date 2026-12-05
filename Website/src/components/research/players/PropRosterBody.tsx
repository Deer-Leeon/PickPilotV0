"use client";

import { cn } from "@/lib/cn";
import type { BroadcastPropGame } from "@/lib/research/broadcast/broadcastProps";
import { matchesQueue, sidePlayers, type PropCategory, type PropSort, type RosterSide } from "@/lib/research/broadcast/propQueue";
import { PropRosterRow } from "./PropRosterRow";

const CATEGORIES = [
  { id: "ALL", label: "All" },
  { id: "PTS", label: "PTS" },
  { id: "REB", label: "REB" },
  { id: "AST", label: "AST" },
  { id: "3PM", label: "3PM" },
  { id: "RA", label: "R+A" },
] as const satisfies readonly { id: PropCategory; label: string }[];

const SORTS = [
  { id: "slate", label: "Lineup" },
  { id: "grade", label: "Grade" },
  { id: "hitRate", label: "Hit rate" },
] as const;

export interface PropRosterBodyProps {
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
  /** Name, line and grade on each row, with room between them. */
  brief?: boolean;
  /** How the list scrolls: in its own area beside the chart, or with the sheet it sits in. */
  listClassName?: string;
}

/** The roster's team switch, search, sort and categories, then the matching players. */
export function PropRosterBody({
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
  brief = false,
  listClassName,
}: PropRosterBodyProps) {
  return (
    <>
      <div className={brief ? "p-4" : "p-3"}>
        {game ? (
          <div className="mb-2 grid grid-cols-3 gap-1" role="tablist" aria-label="Team">
            {([
              { id: "away", label: game.awayAbbr },
              { id: "home", label: game.homeAbbr },
              { id: "both", label: "Both" },
            ] as const).map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={side === item.id}
                onClick={() => onSide(item.id)}
                className={cn(
                  "rounded-md px-2 py-1 text-caption font-medium",
                  side === item.id ? "bg-selected text-selected-fg" : "bg-inset text-fg-soft hover:bg-raised hover:text-fg",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        ) : null}
        <input
          value={query}
          onChange={(event) => onQuery(event.target.value)}
          placeholder="Search players"
          aria-label="Search players"
          className="w-full rounded-lg bg-inset px-3 py-1.5 text-body text-fg outline-none placeholder:text-fg-muted"
        />
        <p className="mt-3 text-caption font-medium text-fg-subtle">Sort by</p>
        <div className="mt-1 grid grid-cols-3 gap-1 rounded-lg bg-inset p-0.5" role="radiogroup" aria-label="Sort by">
          {SORTS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={sort === item.id}
              onClick={() => onSort(item.id)}
              className={cn(
                "rounded-md px-1 py-1 text-caption font-medium",
                sort === item.id ? "bg-selected text-selected-fg" : "text-fg-soft hover:bg-raised hover:text-fg",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
        <p className="mt-3 text-caption font-medium text-fg-subtle">Featured stat</p>
        <div className="mt-1 flex flex-wrap gap-1" role="radiogroup" aria-label="Featured stat">
          {CATEGORIES.map((item) => (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={category === item.id}
              onClick={() => onCategory(item.id)}
              className={cn(
                "rounded-md px-2 py-1 text-caption font-medium",
                category === item.id ? "bg-selected text-selected-fg" : "bg-inset text-fg-soft hover:bg-raised hover:text-fg",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
      <div className={listClassName}>
        <ul className={cn(brief ? "space-y-1.5 px-3 py-3" : "space-y-1 px-2 py-2")}>
          {sidePlayers(game, side).filter((player) => matchesQueue(player, query, category)).map((player) => {
            const opponentId = player.opponentName ? game?.players.find((entry) => entry.name === player.opponentName)?.id ?? null : null;
            return (
              <PropRosterRow
                key={player.id}
                league={league}
                player={player}
                selected={player.id === selectedId}
                compared={player.id === selectedId && opponentId !== null && opponentId === compareId}
                brief={brief}
                onSelect={onSelect}
                onCompare={onCompare}
              />
            );
          })}
        </ul>
      </div>
    </>
  );
}
