"use client";

import { useEffect, useId, useRef, type CSSProperties } from "react";
import { cn } from "@/lib/cn";
import { CONTROL_FILL } from "@/components/ui/Button";
import { blurOnEnter, SEARCH_INPUT_PROPS } from "@/components/ui/searchInput";
import { SideScroller } from "@/components/ui/SideScroller";
import type { BroadcastPropGame, BroadcastPropPlayer } from "@/lib/research/broadcast/broadcastProps";
import { matchesQueue, sidePlayers, type PropCategory, type PropSort, type RosterSide } from "@/lib/research/broadcast/propQueue";
import { gradeRank } from "@/lib/research/grades";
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

/** The radio the reader left checked in this group. */
function checkedValue(root: HTMLElement, filter: "cat" | "sort"): string | undefined {
  return root.querySelector<HTMLInputElement>(`input[data-filter="${filter}"]:checked`)?.value;
}

/** Lineup, grade and hit rate. A phone sheet keeps them in one tray. Everywhere else each option is its own button. */
function SortChoices({
  sort,
  onSort,
  chip,
  name,
  split = false,
}: {
  sort: PropSort;
  onSort: (sort: PropSort) => void;
  chip: string;
  name: string;
  split?: boolean;
}) {
  return (
    <div
      className={cn("flex gap-1", split ? "mt-1 @min-[36rem]/filters:w-max" : "rounded-lg bg-inset p-0.5")}
      role="radiogroup"
      aria-label="Sort by"
    >
      {SORTS.map((item) => (
        <FilterChip
          key={item.id}
          name={name}
          filter="sort"
          value={item.id}
          checked={sort === item.id}
          onChange={() => onSort(item.id)}
          className={cn(
            "rounded-md px-2 text-center text-caption font-medium",
            chip,
            split ? "flex-1 @min-[36rem]/filters:flex-none" : "flex-1",
            split ? CONTROL_FILL : "text-fg-soft hover:bg-raised hover:text-fg active:bg-raised",
          )}
        >
          {item.label}
        </FilterChip>
      ))}
    </div>
  );
}

/** A chip whose check is the browser's, so the board can follow it before the page's scripts attach. */
function FilterChip({
  name,
  filter,
  value,
  checked,
  onChange,
  className,
  children,
}: {
  name: string;
  filter: "cat" | "sort";
  value: string;
  checked: boolean;
  onChange: () => void;
  className?: string;
  children: string;
}) {
  return (
    <label className={cn("relative has-[:checked]:!bg-selected has-[:checked]:!text-selected-fg", className)}>
      <input
        type="radio"
        name={name}
        value={value}
        defaultChecked={checked}
        data-filter={filter}
        onChange={onChange}
        className="absolute inset-0 cursor-pointer appearance-none"
      />
      <span className="pointer-events-none">{children}</span>
    </label>
  );
}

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
  /** The address for that player. A plain click still calls `onSelect` and stays on this page. */
  hrefFor: (playerId: string) => string;
  /** Name, line and grade on each row, with room between them. */
  brief?: boolean;
  /** How the list scrolls: in its own area beside the chart, or with the sheet it sits in. */
  listClassName?: string;
  /** In a phone sheet: 44px buttons, and a 16px search field so the phone does not zoom into it. */
  touch?: boolean;
}

type ControlsProps = Omit<PropRosterBodyProps, "league" | "selectedId" | "onSelect" | "hrefFor" | "listClassName">;

/** The roster's team switch, search, sort and categories. On a phone the captions stay off and the stats stay on one line. */
export function PropRosterControls({ game, side, query, category, sort, onQuery, onCategory, onSort, onSide, brief = false, touch = false }: ControlsProps) {
  const root = useRef<HTMLDivElement>(null);
  const started = useRef(false);
  // Back and a shared link move the checks. A click has already moved them.
  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const first = !started.current;
    started.current = true;
    if (first) {
      // A chip tapped before this script ran is checked on the page and unknown to the address. The tap wins.
      const cat = CATEGORIES.find((item) => item.id === checkedValue(node, "cat"))?.id;
      const order = SORTS.find((item) => item.id === checkedValue(node, "sort"))?.id;
      if (cat && cat !== category) onCategory(cat);
      if (order && order !== sort) onSort(order);
      const team = node.querySelector<HTMLInputElement>('input[data-roster="side"]:checked')?.value;
      if ((team === "away" || team === "home") && team !== side) onSide(team);
      return;
    }
    const sideInput = node.querySelector<HTMLInputElement>(`input[data-roster="side"][value="${side}"]`);
    if (sideInput && !sideInput.checked) sideInput.checked = true;
    for (const [filter, value] of [
      ["cat", category],
      ["sort", sort],
    ] as const) {
      const input = node.querySelector<HTMLInputElement>(`input[data-filter="${filter}"][value="${value}"]`);
      if (input && !input.checked) input.checked = true;
    }
  }, [side, category, sort, onCategory, onSort, onSide]);
  const chip = touch ? "h-11 min-w-11" : "py-1 max-sm:h-11 max-sm:min-w-11 max-sm:py-0";
  const idle = "bg-inset text-fg-soft hover:bg-raised hover:text-fg active:bg-raised";
  const sideName = useId();
  const catName = useId();
  const sortName = useId();
  const stat = (item: (typeof CATEGORIES)[number]) => (
    <FilterChip
      key={item.id}
      name={catName}
      filter="cat"
      value={item.id}
      checked={category === item.id}
      onChange={() => onCategory(item.id)}
      className={cn("shrink-0 rounded-md px-2 text-center text-caption font-medium", chip, idle)}
    >
      {item.label}
    </FilterChip>
  );
  return (
    <div ref={root} className={touch ? "flex flex-col gap-1.5 px-3 py-2" : brief ? "p-4" : "p-3"}>
      {game ? (
        <div className={cn("grid grid-cols-3 gap-1", !touch && "mb-2")} role="radiogroup" aria-label="Team">
          {([
            { id: "away", label: game.awayAbbr },
            { id: "home", label: game.homeAbbr },
            { id: "both", label: "Both" },
          ] as const).map((item) => (
            <label
              key={item.id}
              className={cn("relative rounded-md px-2 text-center text-caption font-medium has-[:checked]:!bg-selected has-[:checked]:!text-selected-fg", chip, idle)}
            >
              <input
                type="radio"
                name={sideName}
                value={item.id}
                defaultChecked={side === item.id}
                data-roster="side"
                onChange={() => onSide(item.id)}
                className="absolute inset-0 cursor-pointer appearance-none"
              />
              <span className="pointer-events-none">{item.label}</span>
            </label>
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
          touch ? "h-11 text-name" : "py-1.5 text-body max-sm:h-11 max-sm:py-0 max-sm:text-name",
        )}
      />
      {touch ? (
        <>
          <SortChoices sort={sort} onSort={onSort} chip={chip} name={sortName} />
          <SideScroller className="h-11">
            <div className="flex w-max gap-1" role="radiogroup" aria-label="Featured stat">
              {CATEGORIES.map(stat)}
            </div>
          </SideScroller>
        </>
      ) : (
        <div className="@container/filters">
          <div className="mt-3 flex flex-col gap-3 @min-[36rem]/filters:flex-row-reverse @min-[36rem]/filters:items-end @min-[36rem]/filters:justify-between">
            <div className="shrink-0">
              <p className="text-caption font-medium text-fg-subtle @min-[36rem]/filters:text-right">Sort by</p>
              <SortChoices sort={sort} onSort={onSort} chip={chip} name={sortName} split />
            </div>
            <div className="min-w-0">
              <p className="text-caption font-medium text-fg-subtle">Featured stat</p>
              <div className="mt-1 flex flex-wrap gap-1" role="radiogroup" aria-label="Featured stat">
                {CATEGORIES.map(stat)}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** The players that match the filters. */
export function PropRosterList({
  league,
  game,
  selectedId,
  query,
  brief = false,
  onSelect,
  hrefFor,
}: Pick<PropRosterBodyProps, "league" | "game" | "selectedId" | "query" | "brief" | "onSelect" | "hrefFor">) {
  const players: BroadcastPropPlayer[] = sidePlayers(game, "both").filter((player) => matchesQueue(player, query, "ALL"));
  const gradeOrder = new Map([...players].sort((a, b) => gradeOf(a) - gradeOf(b)).map((player, index) => [player.id, index]));
  const rateOrder = new Map([...players].sort((a, b) => rateOf(b) - rateOf(a)).map((player, index) => [player.id, index]));
  return (
    <ul className={cn("roster-rows flex flex-col", brief ? "gap-1.5 px-3 py-3" : "gap-1 px-2 py-2")}>
      {players.map((player) => (
        <PropRosterRow
          key={player.id}
          league={league}
          player={player}
          side={player.teamAbbr === game?.awayAbbr ? "away" : "home"}
          selected={player.id === selectedId}
          brief={brief}
          onSelect={onSelect}
          href={hrefFor(player.id)}
          style={{ "--g": gradeOrder.get(player.id) ?? 0, "--r": rateOrder.get(player.id) ?? 0 } as CSSProperties}
        />
      ))}
    </ul>
  );
}

function gradeOf(player: BroadcastPropPlayer): number {
  return player.prop?.grade ? gradeRank(player.prop.grade) : 99;
}

function rateOf(player: BroadcastPropPlayer): number {
  if (!player.hits || player.hits.total <= 0) return -1;
  return player.hits.hits / player.hits.total;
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
  hrefFor,
  brief = false,
  listClassName,
  touch = false,
}: PropRosterBodyProps) {
  return (
    <div className={cn("roster-board", listClassName && "flex min-h-0 flex-1 flex-col")}>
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
        <PropRosterList league={league} game={game} selectedId={selectedId} query={query} brief={brief} onSelect={onSelect} hrefFor={hrefFor} />
      </div>
    </div>
  );
}
