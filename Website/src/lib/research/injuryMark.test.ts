import { describe, expect, it } from "vitest";
import type { GameRosters, InjuryReportEntry, InjuryStatus } from "@/data/types";
import { reportDate } from "./availability";
import { byMark, gameMarks, injuryMark, isMarked, isOut, orderUnlined } from "./injuryMark";

const game = { date: "2026-12-30", status: "scheduled" } as const;
const filed = "Injury/Illness - Right Ankle Sprain (2026-12-30, NOP@DET). Prior reporting (2026-12-29): He is questionable.";
const twoWay = "G League - Two-Way (2026-12-30, MIL@ATL).";

const entry = (status: InjuryStatus, injury = filed, playerId: string | null = "a"): InjuryReportEntry => ({
  id: `inj-${playerId}`,
  teamId: "det",
  playerId,
  playerName: "A Player",
  position: "G",
  status,
  injury,
  impactNote: null,
  headshotKey: null,
  minutes: null,
  points: null,
  averagesSeason: null,
  withoutHim: null,
});

describe("injuryMark", () => {
  it("marks questionable and doubtful players with the short reason", () => {
    expect(injuryMark(entry("QUESTIONABLE"), game)).toEqual({
      status: "QUESTIONABLE",
      label: "Questionable",
      reason: "Right Ankle Sprain",
      tone: "warn",
      spoken: "Questionable: Right Ankle Sprain",
      gLeague: false,
      minutes: null,
    });
    expect(injuryMark(entry("DOUBTFUL"), game)?.label).toBe("Doubtful");
  });

  it("marks players who are out in red, whatever the reason", () => {
    const mark = injuryMark({ ...entry("OUT"), minutes: 30 }, game);
    expect(mark).toMatchObject({ label: "Out", tone: "bad", spoken: "Out: Right Ankle Sprain", minutes: 30 });
    expect(isOut(mark)).toBe(true);
    expect(isOut(injuryMark(entry("DOUBTFUL"), game))).toBe(false);
    expect(isOut(undefined)).toBe(false);
    expect(injuryMark(entry("OUT", "Rest (2026-12-30, HOU@GSW)."), game)?.reason).toBe("Rest");
    expect(injuryMark(entry("OUT", "Not With Team (2026-12-30, HOU@GSW)."), game)?.reason).toBe("Not with the team");
    expect(injuryMark(entry("OUT"), { ...game, date: "2026-12-31" })).toBeNull();
    expect(injuryMark(entry("OUT"), { ...game, status: "live" })).toBeNull();
  });

  it("leaves other statuses unmarked", () => {
    expect(injuryMark(entry("PROBABLE"), game)).toBeNull();
  });

  it("marks only games that have not started", () => {
    for (const status of ["live", "final", "postponed"] as const) expect(injuryMark(entry("QUESTIONABLE"), { ...game, status })).toBeNull();
  });

  it("keeps an official line to its own date and applies an undated one to any upcoming game", () => {
    expect(reportDate(filed)).toBe("2026-12-30");
    expect(isMarked(entry("QUESTIONABLE"), { ...game, date: "2026-12-31" })).toBe(false);
    const undated = entry("QUESTIONABLE", "Curry (elbow) is questionable for Wednesday.");
    expect(reportDate(undated.injury)).toBeNull();
    expect(injuryMark(undated, { ...game, date: "2026-12-31" })?.reason).toBe("Elbow");
  });

  it("shows the status alone when there is no reason", () => {
    for (const text of ["", "No detail listed", "- (2026-12-30, BOS@CHI).", "Head coach Darko Rajakovic said Sunday that Barnes will sit."]) {
      expect(injuryMark(entry("DOUBTFUL", text), game)).toMatchObject({ reason: null, spoken: "Doubtful" });
    }
  });

  it("includes two-way players", () => {
    expect(injuryMark(entry("QUESTIONABLE", twoWay), game)).toMatchObject({ reason: "Two-way", gLeague: true });
  });
});

describe("gameMarks", () => {
  it("keys both reports by player id and skips entries without one", () => {
    const side = (injuries: InjuryReportEntry[]) => ({ starters: [], bench: [], injuries });
    const rosters = { away: side([entry("QUESTIONABLE"), entry("QUESTIONABLE", filed, null)]), home: side([entry("DOUBTFUL", filed, "b"), entry("OUT", filed, "c"), entry("PROBABLE", filed, "d")]) } as unknown as GameRosters;
    expect([...gameMarks(game, rosters).keys()]).toEqual(["a", "b", "c"]);
  });
});

describe("order of marked players", () => {
  const mark = (status: InjuryStatus, minutes: number | null, injury = filed) => injuryMark({ ...entry(status, injury), minutes }, game)!;
  const rows = [
    { id: "g", injury: mark("OUT", 20, twoWay) },
    { id: "none", injury: mark("OUT", null) },
    { id: "low", injury: mark("OUT", 10) },
    { id: "healthy" },
    { id: "high", injury: mark("OUT", 30) },
    { id: "maybe", injury: mark("QUESTIONABLE", 25) },
  ];
  const ids = (list: readonly { id: string }[]) => list.map((row) => row.id);

  it("lists players who may play, then those out by minutes, then the G League", () => {
    expect(ids(orderUnlined(rows))).toEqual(["healthy", "maybe", "high", "low", "none", "g"]);
    expect(ids(orderUnlined(rows, true))).toEqual(["healthy", "maybe", "none", "low", "high", "g"]);
    expect(byMark(mark("DOUBTFUL", 30), mark("QUESTIONABLE", 10))).toBeLessThan(0);
    expect(byMark(mark("QUESTIONABLE", 30, twoWay), mark("OUT", 10))).toBeGreaterThan(0);
  });
});
