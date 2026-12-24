import { describe, expect, it } from "vitest";
import {
  clubFigures,
  collegeStarters,
  compareRows,
  compareSummary,
  openingFloor,
  starterSamples,
  startersOf,
  type CollegeBoxRow,
  type CollegeClubFigures,
  type CollegeFinal,
  type CollegeStarterGame,
} from "./collegeLineups";

function final(gameId: string, day: number, score: number, opponentScore: number): CollegeFinal {
  return { gameId, startsAt: `2026-12-${String(day).padStart(2, "0")}T00:00Z`, score, opponentScore };
}

function row(gameId: string, playerId: string, over: Partial<CollegeBoxRow> = {}): CollegeBoxRow {
  return { gameId, playerId, name: `P${playerId}`, position: "G", min: 20, pts: 10, reb: 4, ast: 2, fg3m: 1, starter: false, ...over };
}

const blank = { value: null, games: 0 };

function figures(over: Partial<CollegeClubFigures>): CollegeClubFigures {
  return { pts: blank, allowed: blank, margin: blank, reb: blank, ast: blank, fg3m: blank, ...over };
}

describe("clubFigures", () => {
  const finals = [final("a", 1, 80, 70), final("b", 2, 70, 75), final("c", 3, 90, 60), final("d", 9, 100, 50)];

  it("averages the finals before the game and leaves the game itself out", () => {
    const result = clubFigures(finals, [], "2026-12-09T00:00Z");
    expect(result.pts).toEqual({ value: 80, games: 3 });
    expect(result.allowed).toEqual({ value: 205 / 3, games: 3 });
    expect(result.margin).toEqual({ value: 35 / 3, games: 3 });
  });

  it("totals the box rows per game and skips a game with a blank figure", () => {
    const rows = [
      row("a", "1", { reb: 5 }),
      row("a", "2", { reb: 7 }),
      row("a", "3", { min: 0, reb: null }),
      row("b", "1", { reb: 6 }),
      row("c", "1", { reb: 8 }),
      row("c", "2", { reb: null }),
    ];
    const result = clubFigures(finals, rows, "2026-12-09T00:00Z");
    expect(result.reb).toEqual({ value: null, games: 2 });
    expect(result.ast).toEqual({ value: 10 / 3, games: 3 });
  });

  it("stays blank under three games, never 0", () => {
    const result = clubFigures(finals.slice(0, 2), [], "2026-12-09T00:00Z");
    expect(result.pts).toEqual({ value: null, games: 2 });
    expect(result.reb).toEqual({ value: null, games: 0 });
  });
});

describe("compareRows", () => {
  it("bars toward the better side and inverts points allowed", () => {
    const rows = compareRows(
      figures({ pts: { value: 80, games: 5 }, allowed: { value: 70, games: 5 } }),
      figures({ pts: { value: 72.5, games: 5 }, allowed: { value: 65, games: 5 } }),
    );
    expect(rows.find((item) => item.key === "pts")?.edge).toEqual({ side: "away", width: 50 });
    expect(rows.find((item) => item.key === "allowed")?.edge).toEqual({ side: "home", width: 33 });
  });

  it("draws no bar for a blank side or two figures that read the same", () => {
    const rows = compareRows(
      figures({ pts: { value: 80.01, games: 5 }, reb: { value: 30, games: 4 } }),
      figures({ pts: { value: 79.98, games: 5 }, reb: { value: null, games: 1 } }),
    );
    expect(rows.find((item) => item.key === "pts")?.edge).toBeNull();
    expect(rows.find((item) => item.key === "reb")?.edge).toBeNull();
  });

  it("caps the bar at a full half", () => {
    const rows = compareRows(figures({ fg3m: { value: 20, games: 5 } }), figures({ fg3m: { value: 5, games: 5 } }));
    expect(rows.find((item) => item.key === "fg3m")?.edge).toEqual({ side: "away", width: 100 });
  });
});

describe("compareSummary", () => {
  it("counts only rows with both figures", () => {
    const rows = compareRows(
      figures({ pts: { value: 80, games: 5 }, margin: { value: 5, games: 5 }, reb: { value: 30, games: 5 } }),
      figures({ pts: { value: 70, games: 5 }, margin: { value: 2, games: 5 }, reb: { value: null, games: 1 } }),
    );
    expect(compareSummary("TEX", "MEM", rows)).toBe("TEX has the edge in 2 of 2.");
  });

  it("names a split and returns null with nothing to compare", () => {
    const split = compareRows(figures({ pts: { value: 80, games: 5 }, margin: { value: 1, games: 5 } }), figures({ pts: { value: 70, games: 5 }, margin: { value: 3, games: 5 } }));
    expect(compareSummary("TEX", "MEM", split)).toBe("TEX and MEM split the 2 rows.");
    expect(compareSummary("TEX", "MEM", compareRows(figures({}), figures({})))).toBeNull();
  });
});

describe("startersOf", () => {
  it("keeps flagged starters, guards first, then by points, with the cbb prefix", () => {
    const starters = startersOf([
      row("a", "1", { starter: true, position: "C", pts: 20 }),
      row("a", "2", { starter: true, position: "G", pts: 5 }),
      row("a", "3", { starter: true, position: "G", pts: 12 }),
      row("a", "4", { starter: false, position: "G", pts: 30 }),
      row("a", "5", { starter: true, position: "F", pts: 8 }),
    ]);
    expect(starters.map((entry) => entry.player.id)).toEqual(["cbb-3", "cbb-2", "cbb-5", "cbb-1"]);
  });
});

describe("collegeStarters", () => {
  const five = [
    row("a", "1", { starter: null, min: 30, name: "Ann" }),
    row("a", "2", { starter: null, min: 28, name: "Bea" }),
    row("a", "3", { starter: null, min: 26, name: "Cal" }),
    row("a", "4", { starter: null, min: 24, name: "Dee" }),
    row("a", "5", { starter: null, min: 22, name: "Eve" }),
    row("a", "6", { starter: null, min: 10, name: "Fay" }),
  ];

  it("names flagged starters before the tape or minutes", () => {
    const named = collegeStarters(
      five.map((entry, index) => ({ ...entry, starter: index < 5 })),
      ["Fay", "Ann", "Bea", "Cal", "Dee"],
    );
    expect(named?.from).toBe("flag");
    expect(named?.starters.map((entry) => entry.player.name)).toEqual(["Ann", "Bea", "Cal", "Dee", "Eve"]);
  });

  it("names the opening floor when flags were not saved", () => {
    const named = collegeStarters(five, ["Fay", "Ann", "Bea", "Cal", "Dee"]);
    expect(named?.from).toBe("tape");
    expect(named?.starters.map((entry) => entry.player.name).sort()).toEqual(["Ann", "Bea", "Cal", "Dee", "Fay"]);
  });

  it("names the five with the most minutes when flags and tape cannot", () => {
    const named = collegeStarters(five, null);
    expect(named?.from).toBe("minutes");
    expect(named?.starters.map((entry) => entry.player.name)).toEqual(["Ann", "Bea", "Cal", "Dee", "Eve"]);
  });

  it("leaves the five blank when a minute is missing and nothing else can name them", () => {
    const named = collegeStarters(
      five.slice(0, 5).map((entry, index) => (index === 0 ? { ...entry, min: null } : entry)),
      null,
    );
    expect(named).toBeNull();
  });
});

describe("openingFloor", () => {
  it("names five from plays before the first substitution", () => {
    expect(
      openingFloor(
        [
          { type: "Jumpball", team: "DUKE", names: ["Ann"] },
          { type: "JumpShot", team: "DUKE", names: ["Bea"] },
          { type: "Rebound", team: "DUKE", names: ["Cal"] },
          { type: "Foul", team: "DUKE", names: ["Dee"] },
          { type: "Shot", team: "DUKE", names: ["Eve"] },
          { type: "Substitution", team: "DUKE", names: ["Fay"] },
          { type: "Shot", team: "DUKE", names: ["Gus"] },
        ],
        "DUKE",
      ),
    ).toEqual(["Ann", "Bea", "Cal", "Dee", "Eve"]);
  });

  it("leaves the floor unknown when fewer than five were named", () => {
    expect(openingFloor([{ type: "Jumpball", team: "DUKE", names: ["Ann"] }], "DUKE")).toBeNull();
  });
});

function starterGame(gameId: string, day: number, opponentAbbr: string): CollegeStarterGame {
  return { gameId, startsAt: `2026-12-${String(day).padStart(2, "0")}T00:00Z`, opponentAbbr };
}

describe("starterSamples", () => {
  const games = [starterGame("a", 1, "MEM"), starterGame("b", 2, "PSU"), starterGame("c", 3, "MEM"), starterGame("d", 9, "MEM")];

  it("leaves the final itself out and averages the earlier games to a tenth", () => {
    const rows = [
      row("a", "1", { pts: 10, reb: 4, ast: 2 }),
      row("b", "1", { pts: 20, reb: 6, ast: 4 }),
      row("c", "1", { pts: 15, reb: 5, ast: 3 }),
      row("d", "1", { pts: 40, reb: 12, ast: 8 }),
    ];
    const samples = starterSamples("1", rows, games, "2026-12-09T00:00Z", "MEM");
    expect(samples.season).toEqual({ averages: { pts: 15, reb: 5, ast: 3 }, games: 3 });
    expect(samples.l5).toEqual({ averages: { pts: 15, reb: 5, ast: 3 }, games: 3 });
  });

  it("leaves a missed game and a blank figure out of the average", () => {
    const rows = [
      row("a", "1", { pts: 10, reb: 4, ast: 2 }),
      row("b", "1", { min: 0, pts: 0, reb: 0, ast: 0 }),
      row("c", "1", { pts: 20, reb: null, ast: 4 }),
    ];
    const samples = starterSamples("1", rows, games, "2026-12-09T00:00Z", "MEM");
    expect(samples.season).toEqual({ averages: { pts: 10, reb: 4, ast: 2 }, games: 1 });
  });

  it("keeps only earlier meetings with the other club for H2H", () => {
    const rows = [
      row("a", "1", { pts: 10, reb: 4, ast: 2 }),
      row("b", "1", { pts: 20, reb: 6, ast: 4 }),
      row("c", "1", { pts: 14, reb: 2, ast: 6 }),
    ];
    const samples = starterSamples("1", rows, games, "2026-12-09T00:00Z", "MEM");
    expect(samples.h2h).toEqual({ averages: { pts: 12, reb: 3, ast: 4 }, games: 2 });
  });

  it("leaves an empty sample blank, never 0", () => {
    const samples = starterSamples("1", [row("d", "1", { pts: 40 })], games, "2026-12-09T00:00Z", "MEM");
    expect(samples.season).toEqual({ averages: null, games: 0 });
    expect(samples.h2h).toEqual({ averages: null, games: 0 });
  });
});
