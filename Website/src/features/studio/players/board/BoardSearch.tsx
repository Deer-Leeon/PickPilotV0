"use client";

import { useEffect, useState, type RefObject } from "react";
import { MEDIA, useMediaQuery } from "@/hooks/useMediaQuery";
import type { BoardProp } from "@/lib/research/broadcast/boardProps";
import type { SlateHit } from "@/lib/search/slateSearch";
import { SearchField } from "../search/SearchField";
import { SearchHitList } from "../search/SearchHitList";
import { SearchSuggestions } from "../search/SearchNotes";
import { hitHinted, useSearchKeys } from "../search/useSearchKeys";
import type { BoardModel } from "./useBoard";

type Item = { key: string; hit: SlateHit; row?: undefined } | { key: string; row: BoardProp; hit?: undefined };

const ofHit = (hit: SlateHit): Item => ({ key: hit.key, hit });

/** How long after a press its click may still arrive. */
const CLICK_WAIT_MS = 400;

/**
 * On a phone the suggestions push the rows down. This keeps them in place
 * from a press until its click has landed, so the tap hits what it aimed at.
 */
function useHeldPress(active: boolean): boolean {
  const [held, setHeld] = useState(false);
  const watching = active || held;
  useEffect(() => {
    if (!watching) return;
    let timer = 0;
    const done = () => {
      window.clearTimeout(timer);
      setHeld(false);
    };
    const press = () => {
      window.clearTimeout(timer);
      setHeld(true);
    };
    const lift = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(done, CLICK_WAIT_MS);
    };
    window.addEventListener("pointerdown", press, true);
    window.addEventListener("pointerup", lift, true);
    window.addEventListener("pointercancel", done, true);
    window.addEventListener("click", done);
    return () => {
      window.removeEventListener("pointerdown", press, true);
      window.removeEventListener("pointerup", lift, true);
      window.removeEventListener("pointercancel", done, true);
      window.removeEventListener("click", done);
    };
  }, [watching]);
  return held;
}

/** True while the column's own search field is on screen, so `/` belongs there. */
function useColumnSearchShown(): boolean {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const update = () => {
      const column = document.querySelector("[data-players-column]");
      setShown(Boolean(column && column.getClientRects().length > 0));
    };
    update();
    const watch = new ResizeObserver(update);
    watch.observe(document.documentElement);
    window.addEventListener("resize", update);
    return () => {
      watch.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);
  return shown;
}

/** The board search's focus and keys. The arrows walk the strip and then the rows. */
export function useBoardSearch(board: BoardModel, rows: readonly BoardProp[], header: RefObject<HTMLElement | null>, headings: RefObject<HTMLElement | null>) {
  const { search, results } = board;
  const [focused, setFocused] = useState(false);
  const touch = !useMediaQuery(MEDIA.sm);
  const held = useHeldPress(touch && focused);
  const idle = (focused || held) && !results;
  const items: Item[] = results ? [...results.strip.map(ofHit), ...rows.map((row) => ({ key: row.key, row }))] : idle ? search.recent.map(ofHit) : [];
  // Enter opens the best row. A game in the strip leads only when no row matched.
  const start = results && !touch ? (rows.length > 0 ? results.strip.length : 0) : -1;
  const columnShown = useColumnSearchShown();
  const keys = useSearchKeys<Item>({
    query: search.query,
    setQuery: search.setQuery,
    items,
    start,
    shortcuts: !columnShown,
    focused,
    setFocused: (next) => {
      setFocused(next);
      if (next) search.load();
    },
    covered: () => (header.current && getComputedStyle(header.current).position === "sticky" ? header.current.offsetHeight + (headings.current?.offsetHeight ?? 0) : 0),
    onPick: (item) => (item.hit ? search.pick(item.hit) : board.open(item.row)),
    onWarm: (item) => (item.hit ? search.warm(item.hit) : board.warm(item.row.id)),
    hinted: (item) => (item.hit ? hitHinted(item.hit) : Boolean(item.row.injury)),
  });
  const offset = results?.strip.length ?? 0;
  return { ...keys, idle, offset, pickHit: (hit: SlateHit) => keys.pick(ofHit(hit)) };
}

export type BoardSearchKeys = ReturnType<typeof useBoardSearch>;

/** The field above the board. */
export function BoardSearch({ keys }: { keys: BoardSearchKeys }) {
  return <SearchField keys={keys} fill="bg-card" placeholder="Search players, teams or stats" className="w-full min-w-0 @3xl:w-auto @3xl:min-w-56 @3xl:flex-1" />;
}

/** Recent picks and examples while the empty field has focus. */
export function BoardSearchIdle({ board: { search, examples }, keys }: { board: BoardModel; keys: BoardSearchKeys }) {
  if (!keys.idle) return null;
  return (
    <div
      data-board-idle=""
      // Pressing here must not take focus from the field first.
      onMouseDown={(event) => event.preventDefault()}
      // From 640px it floats, so leaving the field never moves what is being clicked.
      className="mx-3 mb-3 flex flex-col gap-3 rounded-xl bg-card p-2 sm:absolute sm:top-14 sm:left-0 sm:z-30 sm:mb-0 sm:w-[26rem] sm:bg-raised sm:shadow-xl sm:[&_[aria-selected=true]]:bg-active sm:[&_[data-search-hit]:hover]:bg-active"
    >
      {search.recent.length > 0 ? (
        <div className="min-w-0">
          <SearchHitList listId={keys.listId} search={search} active={keys.active} setActive={keys.setActive} hint={keys.hint} dropHint={keys.dropHint} onPick={keys.pickHit} label="Recent searches" sections={[{ heading: "Recent", hits: search.recent }]} />
        </div>
      ) : null}
      <div role="group" aria-label="Example searches" className="min-w-0 px-2 pb-1">
        <p className="pb-2 text-caption font-semibold text-fg-subtle">Try</p>
        <SearchSuggestions names={examples} onPick={keys.setQuery} className="" />
      </div>
    </div>
  );
}
