"use client";

import { create } from "zustand";
import { dataRoutes } from "@/lib/routes";
import type { SearchIndex } from "@/lib/search/trending";

type SearchStatus = "idle" | "loading" | "ready" | "failed";

const useStore = create<{ status: SearchStatus; key: string | null; index: SearchIndex | null }>(() => ({ status: "idle", key: null, index: null }));

/**
 * Load the players and trends the search lists, once per revision. The last
 * list stays on screen while a newer one loads, and when it does not load.
 */
export async function loadSearchIndex(league: string, revision: number): Promise<void> {
  const key = dataRoutes.search(league, revision);
  const { status, key: have } = useStore.getState();
  if (have === key && (status === "loading" || status === "ready")) return;
  useStore.setState({ status: "loading", key });
  const index = await fetch(key)
    .then((response) => (response.ok ? (response.json() as Promise<SearchIndex>) : null))
    .catch(() => null);
  if (useStore.getState().key !== key) return;
  useStore.setState(index ? { status: "ready", index } : { status: "failed" });
}

/** The loaded list, or null before the search was opened. */
export function useSearchIndex(): SearchIndex | null {
  return useStore((store) => store.index);
}

export function useSearchStatus(): SearchStatus {
  return useStore((store) => store.status);
}
