import type { League } from "@/data/types";

/** College basketball as a Studio league. The slate stays empty until college pages read the saved slice. */
export const CBB: League = {
  id: "cbb",
  name: "CBB",
  emoji: "🏀",
  seasonLabel: "2026-27",
  seasonShortLabel: "'26-'27",
  teamCount: 365,
};
