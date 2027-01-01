import { describe, expect, it } from "vitest";
import { defenseGroup, enteringRankWindows, enteringRanks, pointsRankBefore, type GroupPointsNight } from "./oppRanks";

describe("entering ranks", () => {
  it("reads a position group from the box-score label", () => {
    expect(defenseGroup("G")).toBe("guards");
    expect(defenseGroup("G-F")).toBe("guards");
    expect(defenseGroup("PG")).toBe("guards");
    expect(defenseGroup("F")).toBe("wings");
    expect(defenseGroup("F-C")).toBe("wings");
    expect(defenseGroup("C")).toBe("bigs");
    expect(defenseGroup("C-F")).toBe("bigs");
  });

  it("shares a tie and waits until that morning has enough games", () => {
    const ranks = enteringRanks(
      [
        { date: "2026-11-01", team: "A", points: 10 },
        { date: "2026-11-01", team: "B", points: 10 },
        { date: "2026-11-02", team: "A", points: 10 },
        { date: "2026-11-02", team: "B", points: 30 },
      ],
      1,
      2,
    );
    expect(ranks.has("2026-11-01|A")).toBe(false);
    expect(ranks.get("2026-11-02|A")).toBe(1);
    expect(ranks.get("2026-11-02|B")).toBe(1);
  });

  it("ranks the fewest points allowed as 1 once fifteen teams have five games", () => {
    const nights: GroupPointsNight[] = [];
    for (let team = 0; team < 15; team++) {
      for (let game = 0; game < 6; game++) {
        nights.push({ date: `2026-11-${String(game + 1).padStart(2, "0")}`, team: `T${team}`, points: (team + 1) * 10 });
      }
    }
    const ranks = enteringRanks(nights);
    expect(ranks.has("2026-11-05|T0")).toBe(false);
    expect(ranks.get("2026-11-06|T0")).toBe(1);
    expect(ranks.get("2026-11-06|T14")).toBe(15);
  });

  it("ranks L5 from the last five earlier games", () => {
    const nights: GroupPointsNight[] = [];
    for (let team = 0; team < 15; team++) {
      for (let game = 0; game < 6; game++) {
        nights.push({ date: `2026-11-${String(game + 1).padStart(2, "0")}`, team: `T${team}`, points: (team + 1) * 10 });
      }
    }
    const ranks = enteringRanks(nights, 5, 15, 5);
    expect(ranks.has("2026-11-05|T0")).toBe(false);
    expect(ranks.get("2026-11-06|T0")).toBe(1);
    expect(pointsRankBefore(nights, "2026-11-06", "T0", 5, 15, 5)).toBe(1);
    const windows = enteringRankWindows(nights);
    expect(windows.all.get("2026-11-06|T0")).toBe(enteringRanks(nights).get("2026-11-06|T0"));
    expect(windows.l5.get("2026-11-06|T0")).toBe(1);
  });
});
