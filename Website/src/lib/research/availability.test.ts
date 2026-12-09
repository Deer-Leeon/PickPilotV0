import { describe, expect, it } from "vitest";
import type { InjuryReportEntry, InjuryStatus } from "@/data/types";
import { byAvailability, INJURY_STATUS_LABELS, ruledOut } from "./availability";

const entry = (playerName: string, status: InjuryStatus): InjuryReportEntry => ({
  id: `inj-${playerName}`,
  teamId: "nyk",
  playerName,
  position: "F",
  status,
  injury: "Ankle",
  impactNote: null,
  headshotKey: null,
});

describe("ruledOut", () => {
  it("keeps only players ruled out, in report order", () => {
    const report = [entry("A", "QUESTIONABLE"), entry("B", "OUT"), entry("C", "DOUBTFUL"), entry("D", "OUT")];
    expect(ruledOut(report).map((item) => item.playerName)).toEqual(["B", "D"]);
  });
});

describe("byAvailability", () => {
  it("puts players ruled out first, then the least likely to play, keeping report order within a status", () => {
    const report = [entry("A", "PROBABLE"), entry("B", "QUESTIONABLE"), entry("C", "OUT"), entry("D", "DOUBTFUL"), entry("E", "OUT")];
    expect(byAvailability(report).map((item) => item.playerName)).toEqual(["C", "E", "D", "B", "A"]);
  });

  it("names every status in words", () => {
    expect(Object.values(INJURY_STATUS_LABELS)).toEqual(["Out", "Doubtful", "Questionable", "Probable"]);
  });
});
