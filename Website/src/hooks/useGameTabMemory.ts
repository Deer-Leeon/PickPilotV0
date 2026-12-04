"use client";

import { useEffect } from "react";
import { useSearchParams, useSelectedLayoutSegment } from "next/navigation";
import { useRecentStore } from "@/components/shell/recentStore";
import { GAME_SECTIONS, type GameSection } from "@/lib/routes";

/**
 * Records the section of a game the reader is on, with the query that goes
 * with it (Classic's form, e.g. "?rotation=full"), so a "Research matchup"
 * link back to the game reopens it there. Classic and Broadcast share the
 * memory: each design's links read the other's entries too.
 */
export function useRememberGameSection(gameId: string | null, section: GameSection | null, search: string) {
  const rememberGameTab = useRecentStore((state) => state.rememberGameTab);

  useEffect(() => {
    if (!gameId || !section) return;
    rememberGameTab(gameId, { section, search });
  }, [gameId, section, search, rememberGameTab]);
}

/**
 * Records the tab of a Classic game page the reader is on. Call it from the
 * game layout: the tab is the URL segment below it. Reads the query, so the
 * caller needs a Suspense boundary.
 */
export function useRememberGameTab(gameId: string) {
  const segment = useSelectedLayoutSegment();
  const query = useSearchParams().toString();
  const section = GAME_SECTIONS.includes(segment as GameSection) ? (segment as GameSection) : null;
  useRememberGameSection(gameId, section, query ? `?${query}` : "");
}
