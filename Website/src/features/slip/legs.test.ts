import { describe, expect, it } from "vitest";
import { getSlate, getSlateDates } from "@/data/repository";
import { boardGameId, boardLeg, propLeg } from "./legs";
import { pickCount, slipTitle } from "./slipCopy";

describe("slip legs", () => {
  it("reads the game back from every game-card leg", async () => {
    const [date] = await getSlateDates("nba");
    const [game] = await getSlate("nba", date!.date);
    for (const [market, side] of [
      ["spread", "away"],
      ["moneyline", "home"],
      ["total", "over"],
      ["total", "under"],
    ] as const) {
      const leg = boardLeg("nba", game!, market, side);
      expect(leg && boardGameId(leg.id)).toBe(game!.id);
    }
  });

  it("gives no game for a prop leg or an unknown id", () => {
    const leg = propLeg({ league: "nba", playerId: "jalen-brunson", playerName: "Jalen Brunson", stat: "PTS", line: 26.5, side: "over", price: -110, book: null, matchup: "@ BOS" });
    expect(boardGameId(leg.id)).toBeNull();
    expect(boardGameId("nyk-bos:spread")).toBeNull();
    expect(boardGameId("nyk-bos:alt-spread:away")).toBeNull();
  });

  it("counts picks in the slip's wording", () => {
    expect(pickCount(0)).toBe("0 picks");
    expect(pickCount(1)).toBe("1 pick");
    expect(slipTitle(2)).toBe("Research slip · 2 picks");
  });
});
