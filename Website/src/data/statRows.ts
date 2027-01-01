import { STAT_FAMILIES, STAT_IDS, type StatFamily } from "../lib/research/stats";
import type { SavedPlayerGame } from "./fixtures/nba/realGoat";

const KINDS: Record<StatFamily["kind"], string> = { count: "counting", sum: "combo", weighted: "weighted", yesno: "yes_no" };

/** Every stat as a `stat_definition` row, in menu order. */
export function statRows() {
  return STAT_IDS.map((code, index) => {
    const stat = STAT_FAMILIES[code];
    return {
      league_id: 1, code, label: stat.label, short_label: stat.shortLabel, kind: KINDS[stat.kind],
      components: stat.components.map((part) => (part === "threes" ? "fg3m" : part)), sort_order: index + 1, is_active: true,
    };
  });
}

/** The `player_game.stats` column: steals, blocks and the first two quarters, as far as they are known. */
export function gameStats({ stl, blk, q1, q2 }: Pick<SavedPlayerGame, "stl" | "blk" | "q1" | "q2">): Record<string, unknown> {
  return {
    ...(stl === undefined ? {} : { stl, blk }),
    ...(q1 === undefined ? {} : { q1, q2 }),
  };
}
