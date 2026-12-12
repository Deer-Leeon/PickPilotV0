"use client";

import { cn } from "@/lib/cn";
import { blurOnEnter, SEARCH_INPUT_PROPS } from "@/components/ui/searchInput";
import { SideScroller } from "@/components/ui/SideScroller";
import type { BroadcastPropGame, BroadcastPropPlayer } from "@/lib/research/broadcast/broadcastProps";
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
  /** Name, line and grade on each row, with room between them. */
  brief?: boolean;
  /** How the list scrolls: in its own area beside the chart, or with the sheet it sits in. */
  listClassName?: string;
  /** In a phone sheet: 44px buttons, and a 16px search field so the phone does not zoom into it. */
  touch?: boolean;
}

type ControlsProps = Omit<PropRosterBodyProps, "league" | "selectedId" | "onSelect" | "listClassName">;

/** The roster's team switch, search, sort and categories. On a phone the captions stay off and the stats stay on one line. */
export function PropRosterControls({ game, side, query, category, sort, onQuery, onCategory, onSort, onSide, brief = false, touch = false }: ControlsProps) {
  const chip = touch ? "h-11 min-w-11" : "py-1";
  const chosen = "bg-selected text-selected-fg";
  const idle = "bg-inset text-fg-soft hover:bg-raised hover:text-fg active:bg-raised";
  const stat = (item: (typeof CATEGORIES)[number]) => (
    <button
      key={item.id}
      type="button"
      role="radio"
      aria-checked={category === item.id}
      onClick={() => onCategory(item.id)}
      className={cn("shrink-0 rounded-md px-2 text-caption font-medium", chip, category === item.id ? chosen : idle)}
    >
      {item.label}
    </button>
  );
  return (
    <div className={touch ? "flex flex-col gap-1.5 px-3 py-2" : brief ? "p-4" : "p-3"}>
      {game ? (
        <div className={cn("grid grid-cols-3 gap-1", !touch && "mb-2")} role="tablist" aria-label="Team">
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
              className={cn("rounded-md px-2 text-caption font-medium", chip, side === item.id ? chosen : idle)}
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
      <input
        {...SEARCH_INPUT_PROPS}
        onKeyDown={blurOnEnter}
        value={query}
        onChange={(event) => onQuery(event.target.value)}
        placeholder="Search players"
        aria-label="Search players"
        className={cn(
          "w-full rounded-lg bg-inset px-3 text-fg outline-none placeholder:text-fg-muted",
          touch ? "h-11 text-name" : "py-1.5 text-body",
        )}
      />
      {touch ? null : <p className="mt-3 text-caption font-medium text-fg-subtle">Sort by</p>}
      <div className={cn("grid grid-cols-3 gap-1 rounded-lg bg-inset p-0.5", !touch && "mt-1")} role="radiogroup" aria-label="Sort by">
        {SORTS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="radio"
            aria-checked={sort === item.id}
            onClick={() => onSort(item.id)}
            className={cn(
              "rounded-md px-1 text-caption font-medium",
              chip,
              sort === item.id ? chosen : "text-fg-soft hover:bg-raised hover:text-fg active:bg-raised",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>
      {touch ? null : <p className="mt-3 text-caption font-medium text-fg-subtle">Featured stat</p>}
      {touch ? (
        <SideScroller className="h-11">
          <div className="flex w-max gap-1" role="radiogroup" aria-label="Featured stat">
            {CATEGORIES.map(stat)}
          </div>
        </SideScroller>
      ) : (
        <div className="mt-1 flex flex-wrap gap-1" role="radiogroup" aria-label="Featured stat">
          {CATEGORIES.map(stat)}
        </div>
      )}
    </div>
  );
}

/** The players that match the filters. */
export function PropRosterList({
  league,
  game,
  side,
  selectedId,
  query,
  category,
  brief = false,
  onSelect,
}: Pick<PropRosterBodyProps, "league" | "game" | "side" | "selectedId" | "query" | "category" | "brief" | "onSelect">) {
  const players: BroadcastPropPlayer[] = sidePlayers(game, side).filter((player) => matchesQueue(player, query, category));
  return (
    <ul className={cn(brief ? "space-y-1.5 px-3 py-3" : "space-y-1 px-2 py-2")}>
      {players.map((player) => (
        <PropRosterRow key={player.id} league={league} player={player} selected={player.id === selectedId} brief={brief} onSelect={onSelect} />
      ))}
    </ul>
  );
}

/** The roster's filters, then the matching players. */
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
  brief = false,
  listClassName,
  touch = false,
}: PropRosterBodyProps) {
  return (
    <>
      <PropRosterControls
        game={game}
        side={side}
        query={query}
        category={category}
        sort={sort}
        onQuery={onQuery}
        onCategory={onCategory}
        onSort={onSort}
        onSide={onSide}
        brief={brief}
        touch={touch}
      />
      <div className={listClassName}>
        <PropRosterList league={league} game={game} side={side} selectedId={selectedId} query={query} category={category} brief={brief} onSelect={onSelect} />
      </div>
    </>
  );
}
