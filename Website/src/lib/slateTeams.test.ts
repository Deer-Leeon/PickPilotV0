import { describe, expect, it } from "vitest";
import type { ShellGame, SlateDate, Team } from "@/data/types";
import { groupSlateDates } from "./slateGroups";
import { clubRecords, gamesOnNight, groupsWithTeams, seasonTeams, slateGroupsForTeams, teamNights, teamsByRecord, teamsMatching } from "./slateTeams";

function club(id: string, city: string, nickname: string): Team {
  return { id, leagueId: "nba", abbr: id.toUpperCase(), city, nickname, fullName: `${city} ${nickname}`, color: "#000", logoKey: null, venue: null };
}

function game(date: string, away: Team, home: Team): ShellGame {
  return { id: `${away.id}-${home.id}-${date}`, date, startsAt: `${date}T00:00:00Z`, away: { team: away }, home: { team: home } };
}

function night(date: string, gameCount: number): SlateDate {
  return { date, isToday: false, live: false, gameCount };
}

const celtics = club("bos", "Boston", "Celtics");
const knicks = club("nyk", "New York", "Knicks");
const lakers = club("lal", "Los Angeles", "Lakers");

describe("teamNights", () => {
  const games = [
    game("2026-12-01", knicks, celtics),
    game("2026-12-01", lakers, club("gsw", "Golden State", "Warriors")),
    game("2026-12-03", celtics, lakers),
    game("2026-12-05", knicks, lakers),
  ];

  it("lists the chosen clubs on a night in the order they were picked", () => {
    const nights = teamNights(games, ["bos", "nyk"]);
    expect(nights.get("2026-12-01")?.map((team) => team.id)).toEqual(["bos", "nyk"]);
    expect(nights.get("2026-12-03")?.map((team) => team.id)).toEqual(["bos"]);
    expect(nights.get("2026-12-05")?.map((team) => team.id)).toEqual(["nyk"]);
    expect(nights.has("2026-12-02")).toBe(false);
  });

  it("keeps two chosen clubs who play different games on the same night", () => {
    const nights = teamNights(games, ["lal", "bos"]);
    expect(nights.get("2026-12-01")?.map((team) => team.id)).toEqual(["lal", "bos"]);
  });

  it("matches a club by nickname or abbreviation, and an empty query matches nothing", () => {
    const teams = seasonTeams(games);
    expect(teams.map((team) => team.id)).toEqual(["bos", "gsw", "lal", "nyk"]);
    expect(teamsMatching(teams, "celt").map((team) => team.id)).toEqual(["bos"]);
    expect(teamsMatching(teams, "nyk").map((team) => team.id)).toEqual(["nyk"]);
    expect(teamsMatching(teams, "  ")).toEqual([]);
  });
});

describe("gamesOnNight", () => {
  it("keeps one night and puts the earliest tip first", () => {
    const early = { ...game("2026-04-18", knicks, celtics), startsAt: "2026-04-18T23:00:00Z" };
    const late = { ...game("2026-04-18", lakers, club("gsw", "Golden State", "Warriors")), startsAt: "2026-04-19T02:00:00Z" };
    const other = game("2026-04-19", knicks, lakers);
    expect(gamesOnNight([late, other, early], "2026-04-18").map((entry) => entry.id)).toEqual([early.id, late.id]);
    expect(gamesOnNight([late, other], "2026-04-20")).toEqual([]);
  });
});

describe("teamsByRecord", () => {
  const decided = (status: string, away: Team, awayScore: number | null, home: Team, homeScore: number | null) => ({
    status,
    away: { id: away.id, score: awayScore },
    home: { id: home.id, score: homeScore },
  });

  it("counts finals only, and sorts the best record first without a tie counting", () => {
    const records = clubRecords([
      decided("final", celtics, 110, knicks, 100),
      decided("final", celtics, 99, lakers, 120),
      decided("final", knicks, 100, lakers, 100),
      decided("scheduled", knicks, null, lakers, null),
    ]);
    expect(records).toEqual([
      { id: "bos", wins: 1, losses: 1 },
      { id: "nyk", wins: 0, losses: 1 },
      { id: "lal", wins: 1, losses: 0 },
    ]);
    const warriors = club("gsw", "Golden State", "Warriors");
    expect(teamsByRecord([celtics, knicks, lakers, warriors], records).map((team) => team.id)).toEqual(["lal", "bos", "nyk", "gsw"]);
  });

  it("breaks an equal record by city", () => {
    const cavs = club("cle", "Cleveland", "Cavaliers");
    const records = [
      { id: "bos", wins: 1, losses: 0 },
      { id: "cle", wins: 1, losses: 0 },
    ];
    expect(teamsByRecord([cavs, celtics], records).map((team) => team.id)).toEqual(["bos", "cle"]);
  });
});

describe("slateGroupsForTeams", () => {
  it("drops a month the chosen club misses", () => {
    const dates = [night("2026-12-01", 2), night("2026-12-03", 2)];
    const groups = slateGroupsForTeams(dates, [game("2026-12-03", celtics, knicks)], ["bos"]);
    expect(groups.flatMap((group) => group.dates.map((entry) => entry.date))).toEqual(["2026-12-03"]);
  });

  it("leaves a playoff night in the playoffs", () => {
    const dates = [night("2026-03-30", 6), night("2026-03-31", 6), night("2026-06-13", 1)];
    const groups = groupsWithTeams(groupSlateDates(dates, 10), [game("2026-06-13", celtics, knicks)], ["bos"]);
    expect(groups.map((group) => [group.phase, group.dates.map((entry) => entry.date)])).toEqual([["Playoffs", ["2026-06-13"]]]);
  });
});
