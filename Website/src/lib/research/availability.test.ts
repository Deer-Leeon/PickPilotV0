import { describe, expect, it } from "vitest";
import type { InjuryReportEntry, InjuryStatus } from "@/data/types";
import { byAvailability, INJURY_STATUS_LABELS, outSummary, ruledOut } from "./availability";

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

describe("outSummary", () => {
  it("names the first player out and counts the rest", () => {
    const summary = outSummary([entry("A", "PROBABLE"), entry("B", "OUT"), entry("C", "OUT"), entry("D", "OUT")]);
    expect(summary?.named.playerName).toBe("B");
    expect(summary?.more).toBe(2);
  });

  it("has no extra count when one player is out", () => {
    expect(outSummary([entry("B", "OUT")])?.more).toBe(0);
  });

  it("is null when nobody is ruled out, so nothing reads as zero out", () => {
    expect(outSummary([entry("A", "QUESTIONABLE")])).toBeNull();
    expect(outSummary([])).toBeNull();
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
