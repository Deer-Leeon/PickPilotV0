import { describe, expect, it } from "vitest";
import type { Team } from "@/data/types";
import { clubNights, type ScheduleNight } from "@/lib/research/team/teamLog";
import type { Game } from "@/data/types";
import { coverRecord, lastFiveBefore, lastFiveClub, lastFiveMatchup, winRecord } from "./mockupLastFive";

function night(partial: Partial<ScheduleNight> & Pick<ScheduleNight, "id" | "date" | "awayId" | "homeId">): ScheduleNight {
  return {
    startsAt: `${partial.date}T00:00:00Z`,
    status: "final",
    awayScore: 110,
    homeScore: 100,
    spreadAway: -3.5,
    spreadHome: 3.5,
    total: 220,
    moneylineAway: -150,
    moneylineHome: 130,
    ...partial,
  };
}

const lakers: Team = {
  id: "lal",
  leagueId: "nba",
  abbr: "LAL",
  city: "Los Angeles",
  nickname: "Lakers",
  fullName: "Los Angeles Lakers",
  color: "#FDB927",
  logoKey: "1610612747",
  venue: null,
};

const matchup = { id: "lal-uta", date: "2026-12-18", startsAt: "2026-12-18T02:00:00Z" };

describe("lastFiveBefore", () => {
  const games = [
    night({ id: "g1", date: "2026-12-01", awayId: "lal", homeId: "bos" }),
    night({ id: "g2", date: "2026-12-03", awayId: "lal", homeId: "nyk" }),
    night({ id: "g3", date: "2026-12-05", awayId: "mia", homeId: "lal" }),
    night({ id: "g4", date: "2026-12-08", awayId: "lal", homeId: "chi" }),
    night({ id: "g5", date: "2026-12-10", awayId: "den", homeId: "lal" }),
    night({ id: "g6", date: "2026-12-12", awayId: "lal", homeId: "phx" }),
    night({ id: "later", date: "2026-12-20", awayId: "lal", homeId: "sac" }),
    night({ id: "lal-uta", date: "2026-12-18", startsAt: "2026-12-18T02:00:00Z", awayId: "lal", homeId: "uta", status: "scheduled", awayScore: null, homeScore: null }),
    night({ id: "old", date: "2026-01-02", awayId: "lal", homeId: "bos" }),
  ];
  const nights = clubNights("lal", games, []);

  it("keeps the five finished games before the matchup, newest first", () => {
    expect(lastFiveBefore(nights, matchup).map((row) => row.id)).toEqual(["g6", "g5", "g4", "g3", "g2"]);
  });

  it("leaves the matchup, a later game, and last season out", () => {
    const ids = lastFiveBefore(nights, matchup).map((row) => row.id);
    expect(ids).not.toContain("lal-uta");
    expect(ids).not.toContain("later");
    expect(ids).not.toContain("old");
    expect(ids).not.toContain("g1");
  });

  it("keeps an earlier meeting that shares the matchup's id", () => {
    const rematch = [
      night({ id: "lal-uta", date: "2026-12-10", awayId: "lal", homeId: "uta" }),
      night({ id: "g3", date: "2026-12-14", awayId: "nyk", homeId: "lal" }),
      night({ id: "g4", date: "2026-12-15", awayId: "lal", homeId: "chi" }),
      night({ id: "g5", date: "2026-12-16", awayId: "den", homeId: "lal" }),
      night({ id: "g6", date: "2026-12-17", awayId: "lal", homeId: "phx" }),
      night({ id: "lal-uta", date: "2026-12-18", startsAt: "2026-12-18T02:00:00Z", awayId: "lal", homeId: "uta", status: "scheduled", awayScore: null, homeScore: null }),
    ];
    const five = lastFiveBefore(clubNights("lal", rematch, []), matchup);
    expect(five.map((row) => `${row.date}-${row.id}`)).toEqual([
      "2026-12-17-g6",
      "2026-12-16-g5",
      "2026-12-15-g4",
      "2026-12-14-g3",
      "2026-12-10-lal-uta",
    ]);
  });

  it("keeps fewer than five when that is all the club has played", () => {
    const short = clubNights("lal", games.slice(0, 3), []);
    expect(lastFiveBefore(short, matchup).map((row) => row.id)).toEqual(["g3", "g2", "g1"]);
  });

  it("can keep eight finished games when asked", () => {
    const longer = [
      ...games,
      night({ id: "g0", date: "2026-11-28", awayId: "lal", homeId: "sac" }),
      night({ id: "g00", date: "2026-11-26", awayId: "uta", homeId: "lal" }),
    ];
    expect(lastFiveBefore(clubNights("lal", longer, []), matchup, 8).map((row) => row.id)).toEqual([
      "g6",
      "g5",
      "g4",
      "g3",
      "g2",
      "g1",
      "g0",
      "g00",
    ]);
  });
});

describe("coverRecord", () => {
  it("keeps a push in the list and leaves it out of the record", () => {
    const nights = clubNights(
      "lal",
      [
        night({ id: "cover", date: "2026-12-01", awayId: "lal", homeId: "bos", awayScore: 110, homeScore: 100, spreadAway: -3.5 }),
        night({ id: "push", date: "2026-12-03", awayId: "lal", homeId: "nyk", awayScore: 104, homeScore: 100, spreadAway: -4 }),
        night({ id: "miss", date: "2026-12-05", awayId: "lal", homeId: "mia", awayScore: 100, homeScore: 108, spreadAway: -2.5 }),
      ],
      [],
    );
    const five = lastFiveBefore(nights, matchup);
    expect(five.map((row) => row.id)).toEqual(["miss", "push", "cover"]);
    expect(coverRecord(five)).toEqual({ hits: 1, misses: 1 });
  });

  it("says nothing when no game has a saved spread", () => {
    const nights = clubNights(
      "lal",
      [night({ id: "bare", date: "2026-12-01", awayId: "lal", homeId: "bos", spreadAway: null, spreadHome: null })],
      [],
    );
    const five = lastFiveBefore(nights, matchup);
    expect(five).toHaveLength(1);
    expect(five[0]?.spread).toBeNull();
    expect(coverRecord(five)).toBeNull();
  });
});

describe("winRecord", () => {
  it("counts wins and losses and leaves a tie out", () => {
    expect(winRecord([{ result: "win" }, { result: "loss" }, { result: null }, { result: "win" }])).toEqual({ wins: 2, losses: 1 });
  });

  it("says nothing when no game was decided", () => {
    expect(winRecord([])).toBeNull();
    expect(winRecord([{ result: null }])).toBeNull();
  });
});

describe("lastFiveClub", () => {
  it("marks a missing spread as no line and keeps the score", () => {
    const nights = clubNights(
      "lal",
      [night({ id: "bare", date: "2026-12-01", awayId: "lal", homeId: "bos", awayScore: 112, homeScore: 108, spreadAway: null, spreadHome: null })],
      [],
    );
    const club = lastFiveClub(lakers, nights, matchup, { bos: "BOS" }, { bos: "bos-logo" });
    expect(club.games).toEqual([
      {
        id: "bare",
        date: "2026-12-01",
        opponentId: "bos",
        opponentAbbr: "BOS",
        opponentLogoKey: "bos-logo",
        atHome: false,
        score: 112,
        opponentScore: 108,
        result: "win",
        spread: null,
        mark: null,
      },
    ]);
    expect(club.record).toBeNull();
  });

  it("calls each game a win or a loss, and a tie neither", () => {
    const nights = clubNights(
      "lal",
      [
        night({ id: "won", date: "2026-12-01", awayId: "lal", homeId: "bos", awayScore: 110, homeScore: 100 }),
        night({ id: "lost", date: "2026-12-03", awayId: "nyk", homeId: "lal", awayScore: 104, homeScore: 98 }),
        night({ id: "tied", date: "2026-12-05", awayId: "lal", homeId: "mia", awayScore: 100, homeScore: 100 }),
      ],
      [],
    );
    const club = lastFiveClub(lakers, nights, matchup, {});
    expect(club.games.map((game) => [game.id, game.result])).toEqual([
      ["tied", null],
      ["lost", "loss"],
      ["won", "win"],
    ]);
  });
});

describe("lastFiveMatchup", () => {
  it("reads both clubs and leaves a later game out", () => {
    const team = (id: string, abbr: string): Team => ({ ...lakers, id, abbr, nickname: abbr, fullName: abbr });
    const game = (id: string, date: string, away: string, home: string, status: Game["status"] = "final"): Game => ({
      id,
      leagueId: "nba",
      date,
      startsAt: `${date}T00:00:00Z`,
      status,
      network: "",
      venue: { name: "", city: "" },
      away: { team: team(away, away.toUpperCase()), record: { wins: 0, losses: 0 }, score: status === "final" ? 110 : null },
      home: { team: team(home, home.toUpperCase()), record: { wins: 0, losses: 0 }, score: status === "final" ? 100 : null },
      markets: {
        spread: { away: { line: -3.5, price: -110, book: "FD", isBest: false }, home: { line: 3.5, price: -110, book: "FD", isBest: false } },
        moneyline: { away: { line: null, price: -150, book: "FD", isBest: false }, home: { line: null, price: 130, book: "FD", isBest: false } },
        total: { over: { line: 220, price: -110, book: "FD", isBest: false }, under: { line: 220, price: -110, book: "FD", isBest: false } },
      },
    });
    const schedule = [
      game("earlier", "2026-12-01", "lal", "bos"),
      game("match", "2026-12-10", "lal", "uta", "scheduled"),
      game("later", "2026-12-12", "lal", "phx"),
    ];
    const row = lastFiveMatchup(schedule[1]!, schedule);
    expect(row.away.games.map((entry) => entry.id)).toEqual(["earlier"]);
    expect(row.away.games[0]?.opponentAbbr).toBe("BOS");
    expect(row.home.games).toEqual([]);
  });

  it("copies the matchup AP rank onto each club", () => {
    const team = (id: string, abbr: string): Team => ({ ...lakers, id, abbr, nickname: abbr, fullName: abbr, leagueId: "cbb" });
    const match: Game = {
      id: "duke-unc",
      leagueId: "cbb",
      date: "2026-12-10",
      startsAt: "2026-12-10T00:00:00Z",
      status: "scheduled",
      network: "",
      venue: { name: "", city: "" },
      away: { team: team("duke", "DUKE"), record: { wins: 0, losses: 0 }, score: null, rank: 4 },
      home: { team: team("unc", "UNC"), record: { wins: 0, losses: 0 }, score: null },
      markets: null,
    };
    const row = lastFiveMatchup(match, [match]);
    expect(row.away.rank).toBe(4);
    expect(row.home.rank).toBeUndefined();
  });
});
