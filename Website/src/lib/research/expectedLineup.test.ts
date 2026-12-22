import { describe, expect, it } from "vitest";
import { expectedLineup, lineupLabel } from "./expectedLineup";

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

describe("lineupLabel", () => {
  it("names a confirmed lineup, and marks an expected one as not locked in", () => {
    expect(lineupLabel("confirmed")).toEqual({ label: "Confirmed starters", note: null, tone: "good" });
    expect(lineupLabel("projected")).toEqual({ label: "Expected starters", note: "Not locked in", tone: "warn" });
  });
});
