import { describe, expect, it } from "vitest";
import type { Game } from "@/data/types";
import { isCloseStudioLine, matchesStudioFilter } from "./studioSlate";

function game(network: string, line: number | null): Game {
  return {
    network,
    markets: { spread: { home: { line } } },
  } as Game;
}

describe("studio slate filter", () => {
  it("treats TNT as national and League Pass as not", () => {
    expect(matchesStudioFilter(game("TNT", 7.5), "national")).toBe(true);
    expect(matchesStudioFilter(game("NBA LP", 1.5), "national")).toBe(false);
  });

  it("keeps a posted spread of 3.5 or less and drops a missing line", () => {
    expect(isCloseStudioLine(game("TNT", 3.5))).toBe(true);
    expect(isCloseStudioLine(game("TNT", -2.5))).toBe(true);
    expect(isCloseStudioLine(game("TNT", 7.5))).toBe(false);
    expect(isCloseStudioLine(game("TNT", null))).toBe(false);
  });
});
