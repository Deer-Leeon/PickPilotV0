import { describe, expect, it } from "vitest";
import { cbbGames, cbbTeam } from "./cbbSchedule";
import type { SavedCbbGame, SavedCbbOdds, SavedCbbPoll, SavedCbbStanding, SavedCbbTeam } from "./fixtures/cbb/savedCbb";

const duke: SavedCbbTeam = {
  id: "150",
  abbr: "DUKE",
  city: "Duke",
  nickname: "Duke",
  fullName: "Duke Blue Devils",
  color: "#00539b",
  conference: "Atlantic Coast",
};

const unc: SavedCbbTeam = {
  id: "153",
  abbr: "UNC",
  city: "North Carolina",
  nickname: "North Carolina",
  fullName: "North Carolina Tar Heels",
  color: "#7bafd4",
  conference: "Atlantic Coast",
};

function game(partial: Partial<SavedCbbGame> & Pick<SavedCbbGame, "id" | "date" | "away" | "home">): SavedCbbGame {
  return {
    startsAt: `${partial.date}T00:00Z`,
    status: "final",
    awayScore: 70,
    homeScore: 60,
    awayHalves: null,
    homeHalves: null,
    neutral: false,
    ...partial,
  };
}

function line(gameId: string, date: string): SavedCbbOdds {
  return {
    gameId,
    date,
    book: "FD",
    spread: { away: { line: -3.5, price: -110 }, home: { line: 3.5, price: -110 } },
    moneyline: { away: { line: null, price: -150 }, home: { line: null, price: 130 } },
    total: { over: { line: 145.5, price: -110 }, under: { line: 145.5, price: -110 } },
  };
}

describe("college schedule", () => {
  it("names a club with a cbb id and logo key", () => {
    expect(cbbTeam(duke)).toMatchObject({ id: "cbb-150", leagueId: "cbb", logoKey: "cbb:150", venue: null, conference: "Atlantic Coast" });
  });

  it("leaves a club with no saved conference without one", () => {
    expect(cbbTeam({ ...duke, conference: null }).conference).toBeUndefined();
  });

  it("takes a blank club conference from the saved standing", () => {
    const standings: SavedCbbStanding[] = [
      { team: "150", conference: "ACC", conferenceRank: 1, wins: 1, losses: 0, home: null, road: null },
      { team: "153", conference: "ACC", conferenceRank: 2, wins: 0, losses: 1, home: null, road: null },
    ];
    const games = cbbGames({
      teams: [
        { ...duke, conference: null },
        { ...unc, conference: null },
      ],
      games: [game({ id: "1", date: "2026-11-10", away: "150", home: "153" })],
      odds: [],
      openingOdds: [],
      standings,
    });
    expect(games[0]?.away.team.conference).toBe("ACC");
    expect(games[0]?.home.team.conference).toBe("ACC");
  });

  it("keeps the club conference when the standing names another", () => {
    const games = cbbGames({
      teams: [duke, unc],
      games: [game({ id: "1", date: "2026-11-10", away: "150", home: "153" })],
      odds: [],
      openingOdds: [],
      standings: [{ team: "150", conference: "ACC", conferenceRank: 1, wins: 1, losses: 0, home: null, road: null }],
    });
    expect(games[0]?.away.team.conference).toBe("Atlantic Coast");
  });

  it("drops a game whose club is missing, and leaves a missing line null", () => {
    const games = cbbGames({
      teams: [duke, unc],
      games: [
        game({ id: "1", date: "2026-11-10", away: "150", home: "153" }),
        game({ id: "2", date: "2026-11-11", away: "150", home: "999" }),
      ],
      odds: [],
      openingOdds: [],
    });
    expect(games).toHaveLength(1);
    expect(games[0]?.id).toBe("cbb-150-cbb-153");
    expect(games[0]?.markets).toBeNull();
    expect(games[0]?.openMarkets).toBeNull();
    expect(games[0]?.lineFeed).toBeUndefined();
  });

  it("counts records from earlier finals only, and leaves a 0–0 final unscored", () => {
    const games = cbbGames({
      teams: [duke, unc],
      games: [
        game({ id: "1", date: "2026-11-10", away: "150", home: "153", awayScore: 80, homeScore: 70 }),
        game({ id: "2", date: "2026-11-10", away: "153", home: "150", awayScore: 60, homeScore: 50 }),
        game({ id: "3", date: "2026-11-12", away: "150", home: "153", awayScore: 0, homeScore: 0 }),
        game({ id: "4", date: "2026-11-14", away: "150", home: "153", status: "scheduled", awayScore: null, homeScore: null }),
      ],
      odds: [line("4", "2026-11-14")],
      openingOdds: [],
    });
    expect(games[0]?.away.record).toEqual({ wins: 0, losses: 0 });
    expect(games[1]?.away.record).toEqual({ wins: 0, losses: 0 });
    expect(games[2]?.away.score).toBeNull();
    expect(games[2]?.home.score).toBeNull();
    expect(games[3]?.away.record).toEqual({ wins: 1, losses: 1 });
    expect(games[3]?.home.record).toEqual({ wins: 1, losses: 1 });
    expect(games[3]?.markets?.spread.away.line).toBe(-3.5);
    expect(games[3]?.lineFeed).toBe("odds");
    expect(games[3]?.away.score).toBeNull();
  });

  it("keeps one Studio game when the save stored the same tip twice", () => {
    const row = game({ id: "1", date: "2026-11-10", away: "150", home: "153", awayScore: 80, homeScore: 70 });
    const games = cbbGames({
      teams: [duke, unc],
      games: [row, row, game({ id: "2", date: "2026-11-12", away: "150", home: "153", awayScore: 60, homeScore: 50 })],
      odds: [],
      openingOdds: [],
    });
    expect(games).toHaveLength(2);
    expect(games[1]?.away.record).toEqual({ wins: 1, losses: 0 });
  });

  it("puts the AP rank from the last poll before tip on the game side", () => {
    const polls: SavedCbbPoll[] = [
      { week: 1, publishedAt: "2026-11-09T12:00:00Z", ranks: [{ team: "150", rank: 4, abbr: "DUKE", name: "Duke" }] },
      { week: 2, publishedAt: "2026-11-10T12:00:00Z", ranks: [{ team: "150", rank: 2, abbr: "DUKE", name: "Duke" }] },
    ];
    const games = cbbGames({
      teams: [duke, unc],
      games: [
        game({ id: "1", date: "2026-11-08", startsAt: "2026-11-08T23:00:00Z", away: "150", home: "153" }),
        game({ id: "2", date: "2026-11-10", startsAt: "2026-11-10T00:00:00Z", away: "150", home: "153" }),
        game({ id: "3", date: "2026-11-11", startsAt: "2026-11-11T00:00:00Z", away: "150", home: "153" }),
      ],
      odds: [],
      openingOdds: [],
      polls,
    });
    expect(games[0]?.away.rank).toBeUndefined();
    expect(games[1]?.away.rank).toBe(4);
    expect(games[1]?.home.rank).toBeUndefined();
    expect(games[2]?.away.rank).toBe(2);
  });

  it("copies the saved Neutral flag, and leaves a missing flag and a missing line blank", () => {
    const games = cbbGames({
      teams: [duke, unc],
      games: [
        game({ id: "1", date: "2026-11-10", away: "150", home: "153", neutral: true }),
        game({ id: "2", date: "2026-11-11", away: "150", home: "153", neutral: false }),
        game({ id: "3", date: "2026-11-12", away: "150", home: "153", neutral: null }),
      ],
      odds: [line("1", "2026-11-10")],
      openingOdds: [],
    });
    expect(games[0]?.neutral).toBe(true);
    expect(games[0]?.markets?.spread.away.line).toBe(-3.5);
    expect(games[0]?.lineFeed).toBe("odds");
    expect(games[1]?.neutral).toBe(false);
    expect(games[2]?.neutral).toBeUndefined();
    expect(games[1]?.markets).toBeNull();
    expect(games[1]?.lineFeed).toBeUndefined();
    expect(games[2]?.markets).toBeNull();
  });

  it("puts the saved venue on the game, and keeps the club city when none was saved", () => {
    const games = cbbGames({
      teams: [duke, unc],
      games: [
        game({
          id: "1",
          date: "2026-11-10",
          away: "150",
          home: "153",
          venue: { id: "1914", name: "Dean Smith Center", city: "Chapel Hill", state: "NC" },
        }),
        game({ id: "2", date: "2026-11-11", away: "150", home: "153" }),
      ],
      odds: [],
      openingOdds: [],
    });
    expect(games[0]?.venue).toEqual({ name: "Dean Smith Center", city: "Chapel Hill", state: "NC" });
    expect(games[1]?.venue).toEqual({ name: "North Carolina", city: "North Carolina" });
  });

  it("marks a saved college line as the odds feed, including an opening-only save", () => {
    const games = cbbGames({
      teams: [duke, unc],
      games: [
        game({ id: "1", date: "2026-11-10", away: "150", home: "153" }),
        game({ id: "2", date: "2026-11-11", away: "150", home: "153" }),
        game({ id: "3", date: "2026-11-12", away: "150", home: "153" }),
      ],
      odds: [line("1", "2026-11-10")],
      openingOdds: [line("1", "2026-11-10"), line("2", "2026-11-11")],
    });
    expect(games[0]?.lineFeed).toBe("odds");
    expect(games[0]?.openMarkets?.spread.away.line).toBe(-3.5);
    expect(games[1]?.markets?.spread.away.line).toBe(-3.5);
    expect(games[1]?.lineFeed).toBe("odds");
    expect(games[2]?.markets).toBeNull();
    expect(games[2]?.lineFeed).toBeUndefined();
  });
});
