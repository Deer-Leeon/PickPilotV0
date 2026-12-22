import { describe, expect, it } from "vitest";
import type { InjuryReportEntry, InjuryStatus } from "@/data/types";
import {
  absenceAverages,
  absenceMinutes,
  byAvailability,
  byMinutes,
  formatInjuryAverages,
  injuryReason,
  INJURY_ROWS_SHOWN,
  INJURY_STATUS_LABELS,
  rankRuledOut,
  ruledOut,
  STARTER_STATUS_LABELS,
  starterStatus,
} from "./availability";

const entry = (playerName: string, status: InjuryStatus): InjuryReportEntry => ({
  id: `inj-${playerName}`,
  teamId: "nyk",
  playerId: null,
  playerName,
  position: "F",
  status,
  injury: "Ankle",
  impactNote: null,
  headshotKey: null,
  minutes: null,
  points: null,
  averagesSeason: null,
  withoutHim: null,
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

describe("starterStatus", () => {
  const listed = (playerName: string, status: InjuryStatus, playerId: string | null) => ({ ...entry(playerName, status), playerId });

  it("takes his status from the report by player id, and Active when the report does not list him", () => {
    const report = [listed("Anunoby", "QUESTIONABLE", "og-anunoby"), listed("Hart", "OUT", "josh-hart"), listed("Unknown", "OUT", null)];
    expect(starterStatus("og-anunoby", report)).toBe("QUESTIONABLE");
    expect(starterStatus("josh-hart", report)).toBe("OUT");
    expect(starterStatus("jalen-brunson", report)).toBe("ACTIVE");
    expect(starterStatus("jalen-brunson", [])).toBe("ACTIVE");
  });

  it("does not match a name, only the id", () => {
    expect(starterStatus("anunoby", [listed("anunoby", "OUT", null)])).toBe("ACTIVE");
  });

  it("names Active beside every report status", () => {
    expect(STARTER_STATUS_LABELS).toEqual({ ...INJURY_STATUS_LABELS, ACTIVE: "Active" });
  });
});

describe("byMinutes", () => {
  const played = (playerName: string, status: InjuryStatus, minutes: number | null) => ({ ...entry(playerName, status), minutes });

  it("puts the most minutes per game first and a player with no games last", () => {
    const report = [played("A", "OUT", 12.5), played("B", "PROBABLE", null), played("C", "QUESTIONABLE", 34.1), played("D", "OUT", 20)];
    expect(byMinutes(report).map((item) => item.playerName)).toEqual(["C", "D", "A", "B"]);
  });

  it("keeps the order it was given on a tie, so ruled out comes first after byAvailability", () => {
    const report = [played("A", "QUESTIONABLE", 18), played("B", "OUT", 18), played("C", "PROBABLE", null), played("D", "OUT", null)];
    expect(byMinutes(byAvailability(report)).map((item) => item.playerName)).toEqual(["B", "A", "D", "C"]);
  });

  it("shows three before the rest fold", () => {
    expect(INJURY_ROWS_SHOWN).toBe(3);
  });
});

describe("absenceMinutes", () => {
  const row = (season: number, min: number | null) => ({ season, min });

  it("uses this season when he has played, and last season only when he has not", () => {
    expect(absenceMinutes([row(2026, 8), row(2025, 32)], 2026)).toBe(8);
    expect(absenceMinutes([row(2025, 30), row(2025, 34)], 2026)).toBe(32);
    expect(absenceMinutes([row(2025, 30), row(2025, 34)], 2025)).toBe(32);
    expect(absenceMinutes([row(2026, 0), row(2026, null)], 2026)).toBeNull();
  });
});

describe("formatInjuryAverages", () => {
  it("writes minutes and points, naming last season only when they come from it", () => {
    expect(formatInjuryAverages({ minutes: 31.24, points: 20.06, averagesSeason: 2026 }, 2026)).toBe("31.2 min · 20.1 pts");
    expect(formatInjuryAverages({ minutes: 31.24, points: 20.06, averagesSeason: 2025 }, 2026)).toBe("31.2 min · 20.1 pts · last season");
    expect(formatInjuryAverages({ minutes: null, points: null, averagesSeason: null }, 2026)).toBeNull();
  });
});

describe("absenceAverages", () => {
  const row = (season: number, min: number | null, pts: number) => ({ season, min, pts });

  it("takes minutes and points from the same season, leaving out games he did not play", () => {
    expect(absenceAverages([row(2026, 30, 20), row(2026, 0, 0), row(2026, 34, 26), row(2025, 20, 8)], 2026)).toEqual({
      season: 2026,
      games: 2,
      minutes: 32,
      points: 23,
    });
  });

  it("falls back to last season only when he has not played this one, and is null with no games", () => {
    expect(absenceAverages([row(2026, null, 0), row(2025, 30, 18), row(2025, 26, 12)], 2026)).toEqual({ season: 2025, games: 2, minutes: 28, points: 15 });
    expect(absenceAverages([row(2026, 0, 0)], 2026)).toBeNull();
  });
});

describe("injuryReason", () => {
  it("keeps the official reason and drops the date, the game and the write-up", () => {
    expect(injuryReason("Injury/Illness - Right Metacarpal Fracture (2026-12-10, CHI@ORL). Prior reporting (2026-11-12): Wilson (hand) is expected to miss four to six weeks.")).toBe(
      "Right Metacarpal Fracture",
    );
    expect(injuryReason("Injury/Illness - Left 5th Metatarsal Fracture (Jones Fracture) (2026-12-10, IND@WAS).")).toBe("Left 5th Metatarsal Fracture (Jones Fracture)");
    expect(injuryReason("G League - Two-Way (2026-12-10, CHI@ORL).")).toBe("Two-way");
    expect(injuryReason("G League - On Assignment (2026-12-10, CHI@ORL).")).toBe("On assignment");
    expect(injuryReason("Not With Team (2026-12-10, DEN@GSW). Prior reporting (2026-11-06): Porzingis announced he is stepping away.")).toBe("Not with the team");
    expect(injuryReason("Return to Competition Reconditioning (2026-12-10, IND@WAS).")).toBe("Reconditioning");
  });

  it("reads a diagnosis out of a write-up that has no official line", () => {
    expect(injuryReason("Newell underwent surgery Tuesday for a plantar plate tear in his left great toe, and he will be re-evaluated in four months.")).toBe("Plantar plate tear");
    expect(injuryReason("Veesaar was diagnosed with a torn right ACL and is expected to miss the 2026-27 season.")).toBe("Torn right ACL");
    expect(injuryReason("Dort has been diagnosed with an AC joint sprain in his left shoulder and will be re-evaluated in seven to 10 days.")).toBe("AC joint sprain");
    expect(injuryReason("Grant (calf) has been ruled out for Tuesday's game. He will miss a ninth game due to a left calf strain.")).toBe("Left calf strain");
    expect(injuryReason("Gueye (foot) is ready to begin on-court activities and will be re-evaluated in four weeks.")).toBe("Foot");
    expect(injuryReason("Harris (calf) is out for Tuesday's game. He is still sidelined by the preseason calf strain.")).toBe("Calf strain");
  });
});

describe("rankRuledOut", () => {
  const minutes = (playerName: string, value: number | null, status: InjuryStatus = "OUT") => ({ ...entry(playerName, status), minutes: value });

  it("puts the most minutes first, keeps a tie in report order, and leaves a player with no games last", () => {
    const report = [minutes("Callup", 6), minutes("Star", 32), minutes("Maybe", 40, "QUESTIONABLE"), minutes("Idle", null), minutes("Twin", 32)];
    expect(rankRuledOut(report).map((item) => item.playerName)).toEqual(["Star", "Twin", "Callup", "Idle"]);
  });

  it("ranks last season's minutes when he has not played this season", () => {
    const star = minutes("Star", absenceMinutes([{ season: 2025, min: 32 }], 2026));
    const callup = minutes("Callup", absenceMinutes([{ season: 2026, min: 8 }], 2026));
    const idle = minutes("Idle", absenceMinutes([{ season: 2026, min: 0 }], 2026));
    expect(rankRuledOut([callup, star, idle]).map((item) => item.playerName)).toEqual(["Star", "Callup", "Idle"]);
  });
});
