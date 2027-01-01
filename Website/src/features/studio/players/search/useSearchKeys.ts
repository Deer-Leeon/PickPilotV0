"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useListKeys } from "@/hooks/useListKeys";
import { isTypingTarget } from "@/lib/isTypingTarget";
import { keepInView } from "@/lib/listScroll";
import type { SlateHit } from "@/lib/search/slateSearch";

/**
 * Focus and keyboard for a search field and the results under it. The arrow
 * keys walk `items`, Enter opens one, and Escape closes a hint, clears and then leaves.
 */
export function useSearchKeys<T extends { key: string }>({
  query,
  setQuery,
  items,
  start,
  onPick,
  onWarm,
  shortcuts = true,
  covered,
  quiet = false,
  focused,
  setFocused,
  hinted,
}: {
  query: string;
  setQuery: (query: string) => void;
  items: readonly T[];
  /** The item highlighted before any key. -1 is none. */
  start: number;
  onPick: (item: T) => void;
  onWarm: (item: T) => void;
  /** Whether `/` and Cmd or Ctrl+K reach the field. */
  shortcuts?: boolean;
  /** How much of the list's top a sticky header covers. */
  covered?: () => number;
  /** Leaves the list where it is while the field has no focus. */
  quiet?: boolean;
  /** Held by the caller, whose items depend on it. */
  focused: boolean;
  setFocused: (focused: boolean) => void;
  /** Whether an item opens a hint once the arrow keys reach it. Escape closes that first. */
  hinted?: (item: T) => boolean;
}) {
  const listId = useId();
  const field = useRef<HTMLInputElement>(null);
  const leave = () => {
    field.current?.blur();
    setFocused(false);
  };
  const pick = (item: T) => {
    leave();
    if (quiet) keys.setActive(-1);
    onPick(item);
  };
  // True from an arrow key until the pointer, Escape or new text moves on.
  const [walked, setWalked] = useState(false);
  const dropHint = () => setWalked(false);
  const keys = useListKeys({
    items,
    start,
    onPick: pick,
    onMove: () => setWalked(true),
    onEscape: (event) => {
      // An open hint has already taken this Escape.
      if (hint || event.defaultPrevented) {
        event.preventDefault();
        dropHint();
      } else if (query) {
        event.preventDefault();
        setQuery("");
      } else event.currentTarget.blur();
    },
  });
  const { active } = keys;
  const reached = items[active];
  const hint = walked && focused && reached !== undefined && Boolean(hinted?.(reached));
  const setActive = (index: number) => {
    dropHint();
    keys.setActive(index);
  };
  const [wasFocused, setWasFocused] = useState(focused);
  if (wasFocused !== focused) {
    setWasFocused(focused);
    dropHint();
    if (quiet) setActive(start);
  }
  const [seen, setSeen] = useState(query);
  if (seen !== query) {
    setSeen(query);
    keys.reset();
    dropHint();
  }

  const highlighted = items[active];
  const highlightedKey = highlighted?.key;
  const latest = useRef({ highlighted, onWarm, covered, start, quiet, focused });
  useEffect(() => {
    latest.current = { highlighted, onWarm, covered, start, quiet, focused };
  });
  useEffect(() => {
    if (!highlightedKey) return;
    const { highlighted: item, onWarm: warm, covered: cover, start: first, quiet: still, focused: typing } = latest.current;
    // Typing must not pull the page down to the first result.
    if ((!cover || active !== first) && (!still || typing)) keepInView(document.getElementById(`${listId}-${active}`), cover?.());
    if (!item) return;
    const timer = window.setTimeout(() => warm(item), 150);
    return () => window.clearTimeout(timer);
  }, [highlightedKey, listId, active]);

  useEffect(() => {
    if (!shortcuts) return;
    const onKey = (event: KeyboardEvent) => {
      const input = field.current;
      if (!input || input.getClientRects().length === 0) return;
      const command = (event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === "k";
      const slash = event.key === "/" && !event.metaKey && !event.ctrlKey && !event.altKey && !isTypingTarget(event.target);
      if (!command && !slash) return;
      event.preventDefault();
      input.focus();
      input.select();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shortcuts]);

  return {
    query,
    setQuery,
    listId,
    field,
    focused,
    setFocused,
    shortcuts,
    expanded: items.length > 0,
    activeId: highlighted ? `${listId}-${active}` : undefined,
    active,
    setActive,
    /** The arrow keys reached the highlighted item, so its hint is open. */
    hint,
    dropHint,
    onKeyDown: keys.onKeyDown,
    leave,
    pick,
  };
}

/** Whether a result carries a mark whose hint the arrow keys open. */
export const hitHinted = (hit: SlateHit) => hit.kind === "player" && Boolean(hit.row?.injury);

export type SearchKeys = Omit<ReturnType<typeof useSearchKeys<{ key: string }>>, "pick">;
