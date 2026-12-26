"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { toggleNightPin } from "@/lib/research/studio/nightStrip";

interface NightPinState {
  pins: string[];
  toggle: (league: string, date: string, gameId: string) => void;
}

/**
 * Games pinned on the Matchup strip. Saved in the browser so they survive a
 * reload. There is no sign-in, so this stays on the device.
 *
 * The saved pins load before React hydrates, so components must not render
 * them on the first pass: read them through useNightPins() below.
 */
export const useNightPinStore = create<NightPinState>()(
  persist(
    (set) => ({
      pins: [],
      toggle: (league, date, gameId) => set((state) => ({ pins: toggleNightPin(state.pins, league, date, gameId) })),
    }),
    {
      name: "pickpilot.night-pins",
      version: 1,
      partialize: (state) => ({ pins: state.pins }),
    },
  ),
);
