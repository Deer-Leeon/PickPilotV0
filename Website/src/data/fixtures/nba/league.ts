import type { BookId, League, Sportsbook } from "@/data/types";

export const NBA: League = {
  id: "nba",
  name: "NBA",
  emoji: "🏀",
  seasonLabel: "2026-27",
  seasonShortLabel: "'26-'27",
  teamCount: 30,
};

export const BOOKS: readonly BookId[] = ["FD", "DK", "MGM", "CZR", "PIN"];

/** Brand-like shades, darkened or lightened where needed so the code on the tile stays readable. */
export const SPORTSBOOKS: readonly Sportsbook[] = [
  { id: "FD", name: "FanDuel", color: "#1061c4", onColor: "#ffffff" },
  { id: "DK", name: "DraftKings", color: "#53d337", onColor: "#0b1408" },
  { id: "MGM", name: "BetMGM", color: "#c8a85c", onColor: "#16110a" },
  { id: "CZR", name: "Caesars", color: "#123f31", onColor: "#e4c57c" },
  { id: "PIN", name: "Pinnacle", color: "#0b2545", onColor: "#ff8a4c" },
];
