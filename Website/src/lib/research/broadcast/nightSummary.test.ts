import { describe, expect, it } from "vitest";
import type { Game } from "@/data/types";
import { formatTipTime } from "@/lib/format";
import { nightSummary } from "./nightSummary";

function game(startsAt: string, network: string): Game {
  return { startsAt, network } as Game;
}

describe("nightSummary", () => {
  const early = "2026-11-14T00:30:00Z";
  const late = "2026-11-14T03:00:00Z";

  it("counts the games, names the first tip and the national TV games", () => {
    expect(nightSummary([game(late, "NBA LP"), game(early, "TNT"), game(late, "ESPN")])).toBe(`3 games · first tip ${formatTipTime(early)} · 2 on national TV`);
  });

  it("says one game, and leaves national TV out when there is none", () => {
    expect(nightSummary([game(late, "NBA LP")])).toBe(`1 game · first tip ${formatTipTime(late)}`);
  });

  it("says so when there are no games", () => {
    expect(nightSummary([])).toBe("No games");
  });
});
