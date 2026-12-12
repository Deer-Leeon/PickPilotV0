import { describe, expect, it } from "vitest";
import { expectedLineup } from "./expectedLineup";

describe("expectedLineup", () => {
  it("names a projected lineup and stays quiet once it is confirmed", () => {
    expect(expectedLineup("projected")).toEqual({
      starters: "Expected starters",
      matchup: "Expected matchup",
      note: "Not locked in",
    });
    expect(expectedLineup("confirmed")).toBeNull();
  });
});
