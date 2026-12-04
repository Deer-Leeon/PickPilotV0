"use client";

import { Term } from "@/components/ui/Term";
import { cn } from "@/lib/cn";
import { explain } from "@/lib/glossary";
import type { BroadcastPropGame } from "@/lib/research/broadcast/broadcastProps";
import { matchesQueue, sidePlayers, type PropCategory, type PropSort, type RosterSide } from "@/lib/research/broadcast/propQueue";
import { PropRosterRow } from "./PropRosterRow";

const CATEGORIES = [
  { id: "ALL", label: "ALL" },
  { id: "PTS", label: "PTS" },
  { id: "REB", label: "REB" },
  { id: "AST", label: "AST" },
  { id: "3PM", label: "3PM" },
  { id: "RA", label: "R+A" },
] as const satisfies readonly { id: PropCategory; label: string }[];

const SORTS = [
  { id: "slate", label: "Slate" },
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
  comparing?: { a: string; b: string } | null;
  onClearCompare?: () => void;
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
  comparing = null,
  onClearCompare,
  listClassName,
}: PropRosterBodyProps) {
  return (
    <>
      <div className="p-3">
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
                  "rounded-md px-2 py-1 text-caption",
                  side === item.id ? "bg-control text-fg" : "text-fg-muted hover:text-fg",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        ) : null}
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={query}
            onChange={(event) => onQuery(event.target.value)}
            placeholder="Search"
            aria-label="Search players"
            className="min-w-24 flex-1 rounded-lg bg-inset px-3 py-1.5 text-body text-fg outline-none placeholder:text-fg-muted"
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
                  "min-h-8 rounded-full px-2 py-1.5 text-caption transition sm:min-h-0 sm:py-0.5",
                  sort === item.id ? "bg-control text-fg" : "text-fg-muted hover:text-fg",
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
                "min-h-8 rounded-full px-2 py-1.5 text-caption transition sm:min-h-0 sm:py-0.5",
                category === item.id ? "bg-accent-soft text-accent-fg" : "text-fg-muted hover:text-fg",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
      <p className="px-3 text-caption text-fg-muted">
        The letter is each featured prop&apos;s <Term {...explain("GRADE")}>grade</Term>.
      </p>
      <div className={listClassName}>
        {comparing && onClearCompare ? (
          <p className="flex items-center gap-2 px-3 pt-2 text-caption text-fg-muted">
            Comparing: {comparing.a} vs {comparing.b}
            <button type="button" aria-label="Clear comparison" onClick={onClearCompare} className="text-fg hover:text-fg">×</button>
          </p>
        ) : null}
        <ul className="space-y-1 px-2 py-2">
          {sidePlayers(game, side).filter((player) => matchesQueue(player, query, category)).map((player) => (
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
    </>
  );
}
