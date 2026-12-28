import { describe, expect, it } from "vitest";
import type { Game, Team } from "@/data/types";
import { collegeMatchupResearch, type CollegeMatchupBox } from "./collegeMatchup";
import type { CollegeClubGameTotal } from "./collegeLineups";

const team = (id: string, abbr: string): Team => ({
  id: `cbb-${id}`,
  leagueId: "cbb",
  abbr,
  city: abbr,
  nickname: abbr,
  fullName: abbr,
  color: "#000000",
  logoKey: null,
  venue: null,
  conference: "Atlantic Coast",
});

const duke = team("150", "DUKE");
const unc = team("153", "UNC");
const pitt = team("221", "PITT");

function game(date: string, away: Team, home: Team, awayScore: number | null, homeScore: number | null, extra: Partial<Game> = {}): Game {
  return {
    id: `${away.id}-${home.id}`,
    leagueId: "cbb",
    date,
    startsAt: `${date}T20:00:00Z`,
    status: awayScore === null ? "scheduled" : "final",
    network: "",
    venue: { name: "", city: "" },
    away: { team: away, record: { wins: 0, losses: 0 }, score: awayScore },
    home: { team: home, record: { wins: 0, losses: 0 }, score: homeScore },
    markets: null,
    ...extra,
  };
}

function box(gameId: string, date: string, club: string, playerId: string, over: Partial<CollegeMatchupBox> = {}): CollegeMatchupBox {
  return {
    gameId,
    date,
    team: club,
    playerId,
    name: `P${playerId}`,
    position: "G",
    min: 20,
    pts: 10,
    reb: 4,
    ast: 2,
    fg3m: 1,
    fga: 8,
    starter: true,
    ...over,
  };
}

describe("collegeMatchupResearch", () => {
  const earlier = game("2026-11-10", duke, pitt, 80, 70, { neutral: false });
  const ranked = game("2026-11-20", unc, duke, 60, 75, { neutral: false });
  const opened = game("2026-12-01", duke, unc, null, null, { status: "scheduled", neutral: true });
  const later = game("2026-12-05", duke, unc, 90, 60, { neutral: false });
  const schedule = [earlier, ranked, opened, later];
  const polls = [
    {
      publishedAt: "2026-11-15T12:00:00Z",
      ranks: [{ team: "150", rank: 4 }],
    },
  ];
  const dukeLogs = [
    box("e1", "2026-11-10", "150", "1"),
    box("e1", "2026-11-10", "150", "2", { starter: false, pts: 4 }),
    box("r1", "2026-11-20", "150", "1", { pts: 18 }),
    box("later", "2026-12-05", "150", "1", { pts: 40 }),
  ];
  const uncLogs = [box("r1", "2026-11-20", "153", "9")];

  it("counts scoring share from boxes before tip and leaves a later final out", () => {
    const research = collegeMatchupResearch({
      game: opened,
      schedule,
      awayLogs: dukeLogs,
      homeLogs: uncLogs,
      tape: null,
      awayTape: null,
      homeTape: null,
      polls,
    });
    expect(research.usage.away?.games).toBe(2);
    expect(research.usage.away?.mates.find((mate) => mate.id === "cbb-1")?.pts).toBe(28);
    expect(research.usage.home?.games).toBe(1);
  });

  it("leaves a club with no saved box blank, not a zeroed roster", () => {
    const research = collegeMatchupResearch({
      game: opened,
      schedule,
      awayLogs: null,
      homeLogs: uncLogs,
      tape: null,
      awayTape: null,
      homeTape: null,
      polls,
    });
    expect(research.usage.away?.games).toBe(0);
    expect(research.usage.away?.mates).toEqual([]);
    expect(research.bench.away).toBeNull();
    expect(research.lineups.away).toBeNull();
  });

  it("reads Top 25 from polls before each earlier tip", () => {
    const research = collegeMatchupResearch({
      game: opened,
      schedule,
      awayLogs: dukeLogs,
      homeLogs: uncLogs,
      tape: null,
      awayTape: null,
      homeTape: null,
      polls,
    });
    expect(research.top25.home?.tiles.top25).toEqual({ wins: 0, losses: 1 });
    expect(research.top25.away?.tiles.overall).toEqual({ wins: 2, losses: 0 });
  });

  it("counts Neutral only when the saved flag is true", () => {
    const research = collegeMatchupResearch({
      game: opened,
      schedule,
      awayLogs: dukeLogs,
      homeLogs: uncLogs,
      tape: null,
      awayTape: null,
      homeTape: null,
      polls,
    });
    expect(research.splits.away?.home).toEqual({ wins: 1, losses: 0 });
    expect(research.splits.away?.road).toEqual({ wins: 1, losses: 0 });
    expect(research.splits.neutral).toBe(true);
  });
});

describe("collegeMatchupResearch Lineups", () => {
  const opened = game("2026-12-20", duke, unc, null, null, { status: "scheduled", id: "opened" });
  const dukeEarlier = [
    game("2026-12-01", duke, pitt, 60, 70, { id: "d1" }),
    game("2026-12-02", duke, pitt, 70, 65, { id: "d2" }),
    game("2026-12-03", duke, pitt, 80, 60, { id: "d3" }),
    game("2026-12-04", duke, pitt, 90, 50, { id: "d4" }),
    game("2026-12-05", duke, pitt, 100, 40, { id: "d5" }),
    game("2026-12-06", duke, pitt, 50, 80, { id: "d6" }),
  ];
  const dukeNamed = game("2026-12-09", duke, pitt, 110, 40, { id: "d-named" });
  const uncEarlier = [
    game("2026-12-01", unc, pitt, 80, 70, { id: "u1" }),
    game("2026-12-03", unc, pitt, 75, 65, { id: "u2" }),
  ];
  const uncNamed = game("2026-12-10", unc, pitt, 90, 60, { id: "u-named" });
  const schedule = [...dukeEarlier, dukeNamed, ...uncEarlier, uncNamed, opened];
  const dukeLogs = [box("d-named", "2026-12-09", "150", "1")];
  const uncLogs = [box("u-named", "2026-12-10", "153", "9")];
  const packed = (teamId: string, games: readonly Game[], club: Team): CollegeClubGameTotal[] =>
    games.map((row) => {
      const atHome = row.home.team.id === club.id;
      return {
        teamId,
        gameId: row.id,
        date: row.date,
        startsAt: row.startsAt,
        score: atHome ? row.home.score! : row.away.score!,
        opponentScore: atHome ? row.away.score! : row.home.score!,
        opponentAbbr: (atHome ? row.away.team : row.home.team).abbr,
        reb: 30,
        ast: 12,
        fg3m: 6,
      };
    });
  const pittPool = [
    game("2026-12-01", pitt, duke, 90, 60, { id: "p1" }),
    game("2026-12-02", pitt, duke, 91, 61, { id: "p2" }),
    game("2026-12-03", pitt, duke, 92, 62, { id: "p3" }),
  ];
  const clubTotals = [
    ...packed("cbb-150", [...dukeEarlier, dukeNamed], duke),
    ...packed("cbb-153", [...uncEarlier, uncNamed], unc),
    ...packed("cbb-221", pittPool, pitt),
  ];
  const research = (over: { awayLogs?: readonly CollegeMatchupBox[] | null; clubTotals?: readonly CollegeClubGameTotal[] } = {}) =>
    collegeMatchupResearch({
      game: opened,
      schedule,
      awayLogs: over.awayLogs === undefined ? dukeLogs : over.awayLogs,
      homeLogs: uncLogs,
      tape: null,
      awayTape: null,
      homeTape: null,
      polls: [],
      clubTotals: over.clubTotals,
    });

  it("gives both clubs figureSamples, with L5 from the last earlier finals and the naming final left out", () => {
    const lineups = research().lineups;
    expect(lineups.away?.figureSamples).toBeDefined();
    expect(lineups.home?.figureSamples).toBeDefined();
    expect(lineups.away?.figureSamples?.l5.pts).toEqual({ value: (70 + 80 + 90 + 100 + 50) / 5, games: 5 });
    expect(lineups.away?.figureSamples?.season.pts).toEqual({ value: (60 + 70 + 80 + 90 + 100 + 50) / 6, games: 6 });
    expect(lineups.away?.figureSamples?.season.pts.value).not.toBe(110);
  });

  it("leaves H2H with no meetings blank, never 0", () => {
    const h2h = research().lineups.away?.figureSamples?.h2h;
    expect(h2h?.pts).toEqual({ value: null, games: 0 });
    expect(h2h?.reb).toEqual({ value: null, games: 0 });
    expect(h2h?.pts.value).not.toBe(0);
  });

  it("keeps a club with one or two earlier finals blank", () => {
    const season = research().lineups.home?.figureSamples?.season;
    expect(season?.pts).toEqual({ value: null, games: 2 });
    expect(season?.pts.value).not.toBe(0);
  });

  it("ranks a non-blank season figure from packed totals, leaves a blank figure unranked, and keeps H2H ranks empty", () => {
    const lineups = research({ clubTotals }).lineups;
    expect(lineups.away?.rankSamples?.season.pts).toBe(2);
    expect(lineups.home?.rankSamples?.season.pts).toBeNull();
    expect(lineups.away?.rankSamples?.h2h).toEqual({
      pts: null,
      allowed: null,
      margin: null,
      reb: null,
      ast: null,
      fg3m: null,
    });
  });

  it("leaves lineups.away null when the club has no saved box", () => {
    expect(research({ awayLogs: null }).lineups.away).toBeNull();
  });
});
