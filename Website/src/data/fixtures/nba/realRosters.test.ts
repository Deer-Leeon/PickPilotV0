import { describe, expect, it } from "vitest";
import { savedRostersFromPages } from "./realRosters";

describe("savedRostersFromPages", () => {
  it("keeps a named player on a club and drops a row with no club", () => {
    expect(
      savedRostersFromPages([
        {
          data: [
            { id: 2, first_name: "Jaylen", last_name: "Brown", position: "G", team: { abbreviation: "bos" } },
            { id: 1, first_name: "Jayson", last_name: "Tatum", position: "F", team: { abbreviation: "BOS" } },
            { id: 3, first_name: "No", last_name: "Club", position: "G", team: {} },
          ],
        },
      ]),
    ).toEqual([
      { playerId: 2, name: "Jaylen Brown", team: "BOS", position: "G" },
      { playerId: 1, name: "Jayson Tatum", team: "BOS", position: "F" },
    ]);
  });
});
