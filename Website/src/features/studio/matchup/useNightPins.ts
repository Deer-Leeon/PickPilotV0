"use client";

import { useHydrated } from "@/hooks/useHydrated";
import { pinsForNight } from "@/lib/research/studio/nightStrip";
import { useNightPinStore } from "./nightPinStore";

const NO_PINS: string[] = [];

/**
 * The pins for one Matchup night. Until the page has hydrated it reports
 * none, which is what the server rendered.
 */
export function useNightPins(league: string, date: string) {
  const hydrated = useHydrated();
  const pins = useNightPinStore((state) => state.pins);
  const toggle = useNightPinStore((state) => state.toggle);
  const ids = hydrated ? pinsForNight(pins, league, date) : NO_PINS;
  return {
    hydrated,
    ids,
    pinned: (gameId: string) => ids.includes(gameId),
    toggle: (gameId: string) => toggle(league, date, gameId),
  };
}
