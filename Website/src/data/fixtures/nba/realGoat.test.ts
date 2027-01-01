import { describe, expect, it } from "vitest";
import { boxDates, nextCursor, played, playedMinutes, reduceGoat, scheduleGames, startedVendorIds, type GoatPage } from "./realGoat";

function page(key: string, kind: GoatPage["kind"], data: unknown[], meta?: { next_cursor?: number }): GoatPage {
  return { key, kind, body: { data, meta } };
}

const GAME = {
  id: 10,
  date: "2026-12-08",
  season: 2026,
  status_state: "final",
  visitor_team: { id: 2, abbreviation: "BOS" },
  home_team: { id: 1, abbreviation: "ATL" },
};

describe("played minutes", () => {
  it("reads a clock, a whole number, and treats a blank as missing", () => {
    expect(playedMinutes("21:35")).toBe(21.58);
    expect(playedMinutes("0:00")).toBe(0);
    expect(playedMinutes("")).toBeNull();
    expect(playedMinutes("DNP")).toBeNull();
    expect(played(0)).toBe(false);
    expect(played(21.58)).toBe(true);
  });
});

describe("scheduleGames", () => {
  it("keeps a final's tip and score, and leaves out a final with no score", () => {
    const pages = [
      page("games:2025:0", "games", [
        {
          id: 1,
          date: "2025-10-21",
          season: 2025,
          datetime: "2025-10-21T23:30:00.000Z",
          status_state: "final",
          visitor_team_score: 124,
          home_team_score: 125,
          visitor_team: { abbreviation: "HOU" },
          home_team: { abbreviation: "OKC" },
        },
        {
          id: 2,
          date: "2025-10-22",
          season: 2025,
          datetime: "2025-10-22T23:00:00.000Z",
          status_state: "final",
          visitor_team: { abbreviation: "BOS" },
          home_team: { abbreviation: "PHI" },
        },
        {
          id: 3,
          date: "2026-10-20",
          season: 2026,
          datetime: "2026-10-20T23:00:00.000Z",
          status_state: "final",
          visitor_team_score: 100,
          home_team_score: 90,
          visitor_team: { abbreviation: "BOS" },
          home_team: { abbreviation: "DET" },
        },
      ]),
    ];
    expect(scheduleGames(pages, 2025)).toEqual([
      {
        date: "2025-10-21",
        startsAt: "2025-10-21T23:30:00.000Z",
        status: "final",
        away: "HOU",
        home: "OKC",
        awayScore: 124,
        homeScore: 125,
        season: 2025,
      },
    ]);
  });

  it("keeps the playoff flag when the feed gives one", () => {
    const pages = [
      page("games:2025:0", "games", [
        {
          id: 3,
          date: "2026-04-20",
          season: 2025,
          datetime: "2026-04-20T23:30:00.000Z",
          status_state: "final",
          postseason: true,
          visitor_team_score: 110,
          home_team_score: 104,
          visitor_team: { abbreviation: "BOS" },
          home_team: { abbreviation: "NYK" },
        },
      ]),
    ];
    expect(scheduleGames(pages, 2025)[0]?.postseason).toBe(true);
  });

  it("keeps the score of a game in progress, and lets a later page replace it", () => {
    const early = page("games:2026:0", "games", [
      {
        id: 4,
        date: "2026-12-21",
        season: 2026,
        datetime: "2026-12-22T00:00:00.000Z",
        status_state: "scheduled",
        visitor_team_score: 0,
        home_team_score: 0,
        visitor_team: { abbreviation: "NYK" },
        home_team: { abbreviation: "CLE" },
      },
    ]);
    const live = page("games:live:2026-12-21", "games", [
      {
        id: 4,
        date: "2026-12-21",
        season: 2026,
        datetime: "2026-12-22T00:00:00.000Z",
        status_state: "in_progress",
        status: "2nd Qtr",
        period: 2,
        time: "6:37",
        visitor_team_score: 28,
        home_team_score: 31,
        visitor_team: { abbreviation: "NYK" },
        home_team: { abbreviation: "CLE" },
      },
    ]);
    expect(scheduleGames([early, live], 2026)).toEqual([
      {
        date: "2026-12-21",
        startsAt: "2026-12-22T00:00:00.000Z",
        status: "live",
        away: "NYK",
        home: "CLE",
        awayScore: 28,
        homeScore: 31,
        season: 2026,
        period: 2,
        clock: "6:37",
        gameStatus: "2nd Qtr",
      },
    ]);
    expect(reduceGoat([early, live], null).ids.find((game) => game.vendorId === 4)?.state).toBe("in_progress");
  });
});

describe("reduceGoat", () => {
  const games = page("games:2026:0", "games", [GAME, { ...GAME, id: 11, date: "2026-12-10", status_state: "scheduled", visitor_team: { id: 4, abbreviation: "CHI" }, home_team: { id: 5, abbreviation: "ORL" } }]);

  const box = page("box:2026-12-08", "box", [
    {
      date: "2026-12-08",
      season: 2026,
      status_state: "final",
      home_team: { team: { abbreviation: "ATL" }, players: [{ min: "0:00", pts: 0, reb: 0, ast: 0, player: { id: 9, first_name: "Zero", last_name: "Minutes", position: "G" } }] },
      visitor_team: {
        team: { abbreviation: "BOS" },
        players: [
          { min: "30", pts: 0, reb: 4, ast: 5, fgm: 8, fga: 18, fg3m: 2, fg3a: 7, ftm: 4, fta: 5, turnover: 3, pf: 2, player: { id: 7, first_name: "Jayson", last_name: "Tatum", position: "F" } },
          { min: "", pts: 10, reb: 1, ast: 1, player: { id: 8, first_name: "No", last_name: "Time", position: "G" } },
        ],
      },
    },
  ]);

  it("keeps a played zero and a missing minute, and drops a game that has not started", () => {
    const snapshot = reduceGoat([games, box], null);
    expect(snapshot.ids.map((game) => game.vendorId)).toEqual([10, 11]);
    expect(boxDates(snapshot.ids)).toEqual(["2026-12-08"]);
    expect(startedVendorIds(snapshot.ids, 2026)).toEqual([10]);
    const tatum = snapshot.playerGames.find((row) => row.playerId === 7);
    expect(tatum).toMatchObject({ team: "BOS", pts: 0, min: 30, away: "BOS", home: "ATL", fg3m: 2, fga: 18, tov: 3, pf: 2 });
    expect(snapshot.playerGames.find((row) => row.playerId === 8)?.fg3m).toBeNull();
    expect(snapshot.playerGames.find((row) => row.playerId === 8)?.min).toBeNull();
    expect(snapshot.playerGames.find((row) => row.playerId === 9)?.min).toBe(0);
    expect(snapshot.gaps.boxDates).toEqual([]);
    expect(snapshot.gaps.lineupIds).toEqual([]);
  });

  it("uses the actual lineup and ignores the projection for that game", () => {
    const actual = page("lineups:10:0", "lineups", [
      { game_id: 10, starter: true, position: "SF", player: { id: 7, first_name: "Jayson", last_name: "Tatum", position: "F", team_id: 2, team: { abbreviation: "BOS" } } },
    ]);
    const projected = page("projected:0", "projected", [
      {
        game_id: 10,
        team_id: 2,
        status: "expected",
        lineup: ["PG", "SG", "SF", "PF", "C"].map((position, index) => ({ position, player: { id: 100 + index, first_name: "Proj", last_name: position } })),
      },
    ]);
    const snapshot = reduceGoat([games, actual, projected], null);
    const lineup = snapshot.lineups.find((row) => row.date === "2026-12-08");
    expect(lineup?.source).toBe("actual");
    expect(lineup?.awayPlayers.map((player) => player.playerId)).toEqual([7]);
    expect(lineup?.homePlayers).toEqual([]);
    expect(snapshot.gaps.lineupIds).toEqual([]);
  });

  it("places a starter on the team in the lineup row when his player record names another team", () => {
    const actual = page("lineups:10:0", "lineups", [
      {
        game_id: 10,
        starter: true,
        position: "F",
        team: { id: 2, abbreviation: "BOS" },
        player: { id: 7, first_name: "Jayson", last_name: "Tatum", position: "F", team_id: 27 },
      },
    ]);
    const snapshot = reduceGoat([games, actual], null);
    const lineup = snapshot.lineups.find((row) => row.date === "2026-12-08");
    expect(lineup?.awayPlayers.map((player) => player.name)).toEqual(["Jayson Tatum"]);
    expect(lineup?.homePlayers).toEqual([]);
  });

  it("keeps a projection for a game that has not tipped", () => {
    const projected = page("projected:0", "projected", [
      {
        game_id: 11,
        team_id: 4,
        status: "confirmed",
        lineup: ["PG", "SG", "SF", "PF", "C"].map((position, index) => ({ position, player: { id: 20 + index, first_name: "Chi", last_name: position } })),
      },
    ]);
    const snapshot = reduceGoat([games, projected], null);
    const lineup = snapshot.lineups.find((row) => row.away === "CHI");
    expect(lineup).toMatchObject({ source: "projected", lineupStatus: "confirmed" });
    expect(lineup?.awayPlayers).toHaveLength(5);
    expect(lineup?.awayPlayers.every((player) => player.starter)).toBe(true);
  });

  it("places an injury on the team id from the games list and drops a status it does not know", () => {
    const injuries = page("injuries:0", "injuries", [
      { status: "Out", description: "Ankle", player: { id: 7, first_name: "Jayson", last_name: "Tatum", position: "F", team_id: 2 } },
      { status: "Day-To-Day", description: "Rest", player: { id: 8, first_name: "No", last_name: "Time", position: "G", team_id: 2 } },
    ]);
    const snapshot = reduceGoat([games, injuries], "2026-12-10T03:00:00.000Z");
    expect(snapshot.injuries.savedAt).toBe("2026-12-10T03:00:00.000Z");
    expect(snapshot.injuries.entries).toEqual([
      { playerId: 7, name: "Jayson Tatum", team: "BOS", position: "F", status: "OUT", description: "Ankle" },
    ]);
  });

  it("records a final the box score did not return", () => {
    const snapshot = reduceGoat([games, page("box:2026-12-08", "box", [])], null);
    expect(snapshot.playerGames).toEqual([]);
    expect(snapshot.gaps.boxDates).toEqual(["2026-12-08"]);
  });

  it("leaves an odds page out of the injury list", () => {
    const odds = page("odds:live:2026-12-10:0", "odds", [{ game_id: 11, vendor: "fanduel" }]);
    const snapshot = reduceGoat([games, odds], "2026-12-10T03:00:00.000Z");
    expect(snapshot.injuries.entries).toEqual([]);
    expect(snapshot.injuries.savedAt).toBe("2026-12-10T03:00:00.000Z");
  });

  it("stops when the next cursor is missing", () => {
    expect(nextCursor({ data: [], meta: { per_page: 100 } })).toBeNull();
    expect(nextCursor({ data: [], meta: { next_cursor: 20 } })).toBe(20);
  });
});
