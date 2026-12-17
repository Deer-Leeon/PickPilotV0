"use client";

import { useSyncExternalStore } from "react";
import type { BoardRow } from "@/lib/research/broadcast/playerBoard";

/** The performers list the side card shows while Players is open. */
export interface BoardRail {
  rows: readonly BoardRow[];
  open: (id: string) => void;
}

let rows: readonly BoardRow[] = [];
let opener: (id: string) => void = () => undefined;
let current: BoardRail | null = null;
const listeners = new Set<() => void>();

function openCurrent(id: string) {
  opener(id);
}

/**
 * Remember the list. The server never keeps a copy. Returns whether the card
 * needs to read it again. A new opener alone does not, because every row calls
 * the latest one.
 */
export function publishBoardRail(nextRows: readonly BoardRow[], open: (id: string) => void): boolean {
  if (typeof window === "undefined") return false;
  opener = open;
  if (current?.rows === nextRows) return false;
  rows = nextRows;
  current = { rows, open: openCurrent };
  return true;
}

/** Drop the list when Players unmounts, so another page does not keep it. */
export function clearBoardRail() {
  if (typeof window === "undefined" || current === null) return;
  rows = [];
  current = null;
}

/** Tell the card the list changed. */
export function commitBoardRail() {
  for (const listener of listeners) listener();
}

/** The list Players published, or null on any other page. */
export function useBoardRail(): BoardRail | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => current,
    () => null,
  );
}
