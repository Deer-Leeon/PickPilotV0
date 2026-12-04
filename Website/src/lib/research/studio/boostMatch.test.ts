import { describe, expect, it } from "vitest";
import { noteNamesPlayer, readBoost } from "./boostMatch";

describe("injury note matching", () => {
  it("keeps a note on the named player and nobody else", () => {
    const towns = "Karl-Anthony Towns +3.8 Reb/G boost";
    const tatum = "Tatum +3.4% Usage boost";
    expect(noteNamesPlayer(towns, "Karl-Anthony Towns")).toBe(true);
    expect(noteNamesPlayer(towns, "Jalen Brunson")).toBe(false);
    expect(noteNamesPlayer(towns, "Josh Hart")).toBe(false);
    expect(noteNamesPlayer(tatum, "Jayson Tatum")).toBe(true);
    expect(noteNamesPlayer(tatum, "Jaylen Brown")).toBe(false);
  });

  it("shortens a named note for the duel and points the figure at that player", () => {
    const names = ["Karl-Anthony Towns", "Jalen Brunson", "Jayson Tatum", "Jaylen Brown"];
    expect(readBoost("Karl-Anthony Towns +3.8 Reb/G boost", names)).toEqual({
      tag: "KAT +3.8 Reb/G",
      arrow: "+3.8 Reb/G → K. Towns",
      name: "Karl-Anthony Towns",
    });
    expect(readBoost("Tatum +3.4% Usage boost", names)).toEqual({
      tag: "Tatum +3.4% Usage",
      arrow: "+3.4% Usage → J. Tatum",
      name: "Jayson Tatum",
    });
    expect(readBoost("Bench minutes open up", names)).toEqual({ tag: "Bench minutes open up", arrow: null, name: null });
  });
});
