import { describe, expect, it } from "vitest";
import { cbbBoxesReady, mergeCbbRefresh, mergeTeams } from "./cbbPull";
import type { SavedCbbGame, SavedCbbTeam } from "./fixtures/cbb/savedCbb";
import type { SavedCbb } from "./savedCbbLoad";

function save(finals: number, covered: number): SavedCbb {
  const games = Array.from({ length: finals }, (_, index) => ({
    id: String(index + 1),
    date: "2026-11-02",
    startsAt: "2026-11-02T23:00:00.000Z",
    status: "final" as const,
    away: "1",
    home: "2",
    awayScore: 70,
    homeScore: 68,
    awayHalves: null,
    homeHalves: null,
    neutral: null,
  }));
  const logs = Array.from({ length: covered }, (_, index) => ({
    gameId: String(index + 1),
    date: "2026-11-02",
    team: "1",
    playerId: "9",
    name: "A Player",
    position: "G",
    min: 20,
    pts: 10,
    reb: 2,
    ast: 1,
    fg3m: 1,
    fgm: 4,
    fga: 8,
    starter: null,
  }));
  return {
    revision: 1,
    clubs: { season: 2026, clubs: [] },
    teams: [],
    games,
    logs,
    standings: [],
    polls: [],
    odds: [],
    openingOdds: [],
    props: [],
    plays: [],
    teamIds: [],
    gameIds: [],
    playerIds: [],
  };
}

describe("college box coverage", () => {
  it("rejects a save whose date-filtered boxes left most finals empty", () => {
    expect(cbbBoxesReady(save(10, 2))).toBe(false);
  });

  it("accepts a save with a box on most finals", () => {
    expect(cbbBoxesReady(save(10, 8))).toBe(true);
  });
});

function night(id: string, date: string, startsAt: string, score: number | null = 70): SavedCbbGame {
  return {
    id,
    date,
    startsAt,
    status: score === null ? "scheduled" : "final",
    away: "1",
    home: "2",
    awayScore: score,
    homeScore: score === null ? null : 68,
    awayHalves: null,
    homeHalves: null,
    neutral: null,
  };
}

describe("college refresh merge", () => {
  it("replaces a previous-night tip the next date feed returns, and keeps one row", () => {
    const evening = {
      ...night("late", "2026-12-22", "2026-12-23T00:00:00.000Z", 56),
      neutral: true,
      venue: { id: "1", name: "T-Mobile Arena", city: "Las Vegas", state: "NV" },
    };
    const afternoon = night("early", "2026-12-22", "2026-12-22T17:00:00.000Z", 80);
    const next = night("next", "2026-12-23", "2026-12-23T23:00:00.000Z", null);
    const updated = { ...evening, awayScore: 61, homeScore: 68, neutral: null, venue: null };
    const merged = mergeCbbRefresh(
      [afternoon, evening, evening, next],
      [
        { vendorId: "late", id: "late" },
        { vendorId: "early", id: "early" },
        { vendorId: "next", id: "next" },
      ],
      [updated, next],
      [
        { vendorId: "late", id: "late" },
        { vendorId: "next", id: "next" },
      ],
      ["2026-12-23", "2026-12-24", "2026-12-25"],
    );
    expect(merged.games.map((game) => game.id)).toEqual(["early", "late", "next"]);
    expect(merged.games.find((game) => game.id === "late")).toMatchObject({
      awayScore: 61,
      neutral: true,
      venue: { id: "1", name: "T-Mobile Arena", city: "Las Vegas", state: "NV" },
    });
    expect(merged.gameIds.map((row) => row.id).sort()).toEqual(["early", "late", "next"]);
  });

  it("adds a newly posted game on a coming night", () => {
    const saved = night("old", "2026-12-28", "2026-12-28T22:00:00.000Z", null);
    const added = night("new", "2026-12-28", "2026-12-29T00:00:00.000Z", null);
    const merged = mergeCbbRefresh([saved], [{ vendorId: "old", id: "old" }], [saved, added], [
      { vendorId: "old", id: "old" },
      { vendorId: "new", id: "new" },
    ], ["2026-12-28"]);
    expect(merged.games.map((game) => game.id)).toEqual(["old", "new"]);
  });
});

describe("college team merge", () => {
  it("keeps a saved conference when the next pull left it blank", () => {
    const duke: SavedCbbTeam = { id: "150", abbr: "DUKE", city: "Duke", nickname: "Duke", fullName: "Duke Blue Devils", color: "#00539b", conference: "ACC" };
    expect(mergeTeams([duke], [{ ...duke, conference: null, color: "#001A57" }])).toEqual([{ ...duke, color: "#001A57" }]);
  });
});
