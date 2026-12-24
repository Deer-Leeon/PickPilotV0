import { describe, expect, it } from "vitest";
import type { Game, Team } from "@/data/types";
import { compareStanding, conferencePlace, conferencesFromGames, standingNote, standingRecord, standingsBeforeMatchup } from "./mockupStandings";

describe("compareStanding", () => {
  it("orders by winning percentage, then wins, then abbreviation", () => {
    const rows = [
      { abbr: "BOS", wins: 8, losses: 4 },
      { abbr: "ATL", wins: 4, losses: 2 },
      { abbr: "CHI", wins: 9, losses: 3 },
      { abbr: "DET", wins: 4, losses: 2 },
    ];
    expect([...rows].sort(compareStanding).map((row) => row.abbr)).toEqual(["CHI", "BOS", "ATL", "DET"]);
  });
});

describe("conferencePlace", () => {
  it("names the conference beside the rank", () => {
    expect(conferencePlace(3, "East")).toBe("3rd East");
    expect(conferencePlace(1, "West")).toBe("1st West");
    expect(conferencePlace(1, "Big Ten")).toBe("1st Big Ten");
  });

  it("says nothing when the rank or the conference is missing", () => {
    expect(conferencePlace(null, "East")).toBeNull();
    expect(conferencePlace(3, null)).toBeNull();
    expect(conferencePlace(0, "East")).toBeNull();
  });
});

describe("standingRecord", () => {
  it("keeps a saved pair and leaves a missing side out", () => {
    expect(standingRecord(9, 12)).toEqual({ wins: 9, losses: 12 });
    expect(standingRecord(null, 12)).toBeNull();
    expect(standingRecord(9, null)).toBeNull();
  });
});

describe("standingNote", () => {
  it("joins the conference place, home, and road", () => {
    expect(standingNote({ conference: "East", conferenceRank: 12, home: { wins: 3, losses: 7 }, road: { wins: 4, losses: 7 } })).toBe(
      "12th East · Home 3-7 · Road 4-7",
    );
  });

  it("omits a missing rank or split, and says nothing when none of them is known", () => {
    expect(standingNote({ conference: "East", conferenceRank: 3, home: { wins: 7, losses: 3 }, road: null })).toBe("3rd East · Home 7-3");
    expect(standingNote({ conference: null, conferenceRank: 3, home: null, road: { wins: 6, losses: 4 } })).toBe("Road 6-4");
    expect(standingNote({ conference: "East", conferenceRank: null, home: null, road: null })).toBeNull();
  });
});

describe("standingsBeforeMatchup", () => {
  const team = (abbr: string): Team => ({
    id: abbr.toLowerCase(),
    leagueId: "nba",
    abbr,
    city: abbr,
    nickname: abbr,
    fullName: abbr,
    color: "#000000",
    logoKey: null,
    venue: null,
  });
  const game = (
    id: string,
    date: string,
    away: string,
    home: string,
    awayScore: number | null,
    homeScore: number | null,
    status: Game["status"] = "final",
  ): Game => ({
    id,
    leagueId: "nba",
    date,
    startsAt: `${date}T00:00:00Z`,
    status,
    network: "",
    venue: { name: "", city: "" },
    away: { team: team(away), record: { wins: 0, losses: 0 }, score: awayScore },
    home: { team: team(home), record: { wins: 0, losses: 0 }, score: homeScore },
    markets: null,
  });

  it("counts finals before the matchup and ranks each conference", () => {
    const matchup = game("was-mia", "2026-12-03", "WAS", "MIA", null, null, "scheduled");
    const schedule = [
      game("was-cha", "2026-11-30", "WAS", "CHA", 103, 115),
      game("orl-was", "2026-11-28", "ORL", "WAS", 116, 91),
      game("mia-atl", "2026-12-01", "MIA", "ATL", 105, 100),
      matchup,
      game("was-later", "2026-12-05", "WAS", "BOS", 120, 100),
    ];
    const row = standingsBeforeMatchup(matchup, schedule, { WAS: "East", MIA: "East", CHA: "East", ORL: "East", ATL: "East", BOS: "East" });
    expect(row.away.record).toEqual({ wins: 0, losses: 2 });
    expect(row.away.road).toEqual({ wins: 0, losses: 1 });
    expect(row.away.home).toEqual({ wins: 0, losses: 1 });
    expect(row.home.record).toEqual({ wins: 1, losses: 0 });
    expect(row.home.road).toEqual({ wins: 1, losses: 0 });
    expect(row.home.home).toBeNull();
    expect(row.home.conferenceRank).toBe(2);
    expect(row.away.conferenceRank).toBe(5);
  });

  it("leaves a club with no finished game before this one without a record", () => {
    const matchup = game("was-mia", "2026-12-03", "WAS", "MIA", null, null, "scheduled");
    const row = standingsBeforeMatchup(matchup, [matchup], { WAS: "East", MIA: "East" });
    expect(row.away.record).toBeNull();
    expect(row.away.conferenceRank).toBeNull();
    expect(row.home.record).toBeNull();
  });

  it("ranks a college conference from earlier finals and copies the AP rank", () => {
    const club = (abbr: string, conference: string): Team => ({ ...team(abbr), leagueId: "cbb", conference });
    const college = (
      id: string,
      date: string,
      away: string,
      home: string,
      awayScore: number | null,
      homeScore: number | null,
      extra: Partial<Game> = {},
    ): Game => ({
      ...game(id, date, away, home, awayScore, homeScore, extra.status ?? "final"),
      leagueId: "cbb",
      away: { team: club(away, extra.away?.team.conference ?? "Atlantic Coast"), record: { wins: 0, losses: 0 }, score: awayScore, ...(extra.away?.rank != null ? { rank: extra.away.rank } : {}) },
      home: { team: club(home, extra.home?.team.conference ?? "Atlantic Coast"), record: { wins: 0, losses: 0 }, score: homeScore, ...(extra.home?.rank != null ? { rank: extra.home.rank } : {}) },
      ...("neutral" in extra ? { neutral: extra.neutral } : {}),
    });
    const matchup = college("duke-unc", "2026-12-03", "DUKE", "UNC", null, null, {
      status: "scheduled",
      away: { team: club("DUKE", "Atlantic Coast"), record: { wins: 0, losses: 0 }, score: null, rank: 4 },
      home: { team: club("UNC", "Atlantic Coast"), record: { wins: 0, losses: 0 }, score: null },
    });
    const schedule = [
      college("duke-wake", "2026-11-30", "DUKE", "WAKE", 80, 70),
      college("unc-ncsu", "2026-11-28", "UNC", "NCSU", 75, 70),
      college("duke-uva", "2026-12-01", "UVA", "DUKE", 60, 72, { neutral: true }),
      matchup,
      college("duke-later", "2026-12-05", "DUKE", "SYR", 90, 50),
    ];
    const conferences = conferencesFromGames(schedule);
    const row = standingsBeforeMatchup(matchup, schedule, conferences);
    expect(row.away.record).toEqual({ wins: 2, losses: 0 });
    expect(row.away.road).toEqual({ wins: 1, losses: 0 });
    expect(row.away.home).toBeNull();
    expect(row.away.conferenceRank).toBe(1);
    expect(row.away.rank).toBe(4);
    expect(row.home.record).toEqual({ wins: 1, losses: 0 });
    expect(row.home.conferenceRank).toBe(2);
    expect(row.home.rank).toBeUndefined();
    const later = standingsBeforeMatchup(matchup, schedule, conferences);
    expect(later.away.conferenceRank).toBe(1);
  });

  it("keeps a Neutral final in the record and out of Home and Road", () => {
    const matchup = game("was-mia", "2026-12-03", "WAS", "MIA", null, null, "scheduled");
    const neutral: Game = { ...game("was-cha", "2026-11-30", "WAS", "CHA", 103, 115), neutral: true };
    const row = standingsBeforeMatchup(matchup, [neutral, matchup], { WAS: "East", MIA: "East", CHA: "East" });
    expect(row.away.record).toEqual({ wins: 0, losses: 1 });
    expect(row.away.home).toBeNull();
    expect(row.away.road).toBeNull();
  });
});

describe("conferencesFromGames", () => {
  it("reads each club's conference from the season games", () => {
    const duke: Team = { id: "cbb-150", leagueId: "cbb", abbr: "DUKE", city: "Duke", nickname: "Duke", fullName: "Duke", color: "#000", logoKey: null, venue: null, conference: "Atlantic Coast" };
    const kansas: Team = { id: "cbb-2305", leagueId: "cbb", abbr: "KU", city: "Kansas", nickname: "Kansas", fullName: "Kansas", color: "#000", logoKey: null, venue: null, conference: "Big 12" };
    const games: Game[] = [
      {
        id: "cbb-150-cbb-2305",
        leagueId: "cbb",
        date: "2026-12-03",
        startsAt: "2026-12-03T00:00:00Z",
        status: "scheduled",
        network: "",
        venue: { name: "", city: "" },
        away: { team: duke, record: { wins: 0, losses: 0 }, score: null },
        home: { team: kansas, record: { wins: 0, losses: 0 }, score: null },
        markets: null,
      },
    ];
    expect(conferencesFromGames(games)).toEqual({ DUKE: "Atlantic Coast", KU: "Big 12" });
  });
});
