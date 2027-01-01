import { describe, expect, it } from "vitest";
import { allowedAttemptNights, defenseRatingNights, pullUpNights, zoneNights } from "./filterNights";

describe("filter nights", () => {
  it("weights a team's defensive rating by minutes", () => {
    const nights = defenseRatingNights(
      [
        { date: "2026-12-08", team: "BOS", playerId: 1, defRating: 100 },
        { date: "2026-12-08", team: "BOS", playerId: 2, defRating: 110 },
      ],
      [
        { date: "2026-12-08", team: "BOS", playerId: 1, min: 30 },
        { date: "2026-12-08", team: "BOS", playerId: 2, min: 10 },
      ],
    );
    expect(nights).toEqual([{ date: "2026-12-08", team: "BOS", value: 102.5 }]);
  });

  it("credits attempts and pull-up shooting to the team that allowed them", () => {
    const attempts = allowedAttemptNights(
      [{ date: "2026-12-08", team: "ATL", away: "BOS", home: "ATL", fg3a: 12, fta: 4, min: 28 }],
      "fg3a",
    );
    expect(attempts).toEqual([{ date: "2026-12-08", team: "BOS", value: 12 }]);
    const pull = pullUpNights(
      [{ date: "2026-12-08", team: "ATL", pullFgm: 3, pullFga: 10 }],
      [{ date: "2026-12-08", away: "BOS", home: "ATL" }],
    );
    expect(pull).toEqual([{ date: "2026-12-08", team: "BOS", value: 30 }]);
    const zone = zoneNights(
      [{ date: "2026-12-08", team: "ATL", zone: "ra", fgm: 4, fga: 8 }],
      "ra",
      [{ date: "2026-12-08", away: "BOS", home: "ATL" }],
    );
    expect(zone).toEqual([{ date: "2026-12-08", team: "BOS", value: 50 }]);
  });
});
