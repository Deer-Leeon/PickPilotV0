import { describe, expect, it } from "vitest";
import type { Game, Team } from "@/data/types";
import { clubNights, toScheduleNight } from "@/lib/research/team/teamLog";
import { collegeTeamBoxLines, collegeTeamResearch, lastFiveSeason, type CollegeTeamBox } from "./collegeTeam";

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
  conference: "Big Ten",
});

const msu = team("127", "MSU");
const duke = team("150", "DUKE");
const unc = team("153", "UNC");

function game(date: string, away: Team, home: Team, awayScore: number | null, homeScore: number | null, extra: Partial<Game> = {}): Game {
  return {
    id: `${away.id}-${home.id}-${date}`,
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

function box(gameId: string, date: string, over: Partial<CollegeTeamBox> = {}): CollegeTeamBox {
  return { gameId, date, team: "127", min: 20, pts: 10, reb: 4, ast: 2, fg3m: 1, ...over };
}

const polls = [
  { publishedAt: "2026-11-09T08:00:00Z", ranks: [{ team: "150", rank: 4 }] },
  { publishedAt: "2026-12-21T08:00:00Z", ranks: [{ team: "127", rank: 5 }] },
];

describe("collegeTeamBoxLines", () => {
  const played = game("2026-11-10", duke, msu, 70, 80, { neutral: false });

  it("sums played rows and leaves a club with no box absent", () => {
    expect(collegeTeamBoxLines(msu, [played], [box("g1", "2026-11-10"), box("g1", "2026-11-10", { pts: 8, reb: 3, ast: 1 })])).toEqual([
      { date: "2026-11-10", teamId: "cbb-127", opponentId: "cbb-150", pts: 18, reb: 7, ast: 3 },
    ]);
    expect(collegeTeamBoxLines(msu, [played], null)).toEqual([]);
  });

  it("leaves a game with a blank played figure out of the line", () => {
    expect(collegeTeamBoxLines(msu, [played], [box("g1", "2026-11-10", { reb: null })])).toEqual([]);
  });
});

describe("lastFiveSeason", () => {
  it("keeps the five latest decided finals, including the last game, and drops a tie", () => {
    const schedule = [
      game("2026-11-01", duke, msu, 60, 70, { neutral: false }),
      game("2026-11-05", msu, unc, 80, 80, { neutral: false }),
      game("2026-11-10", duke, msu, 70, 75, { neutral: false }),
      game("2026-11-15", msu, unc, 66, 60, { neutral: false }),
      game("2026-11-20", duke, msu, 50, 55, { neutral: false }),
      game("2026-11-25", msu, unc, 90, 70, { neutral: false }),
      game("2026-12-01", duke, msu, 40, 50, { neutral: false }),
    ];
    const nights = clubNights(msu.id, schedule.map(toScheduleNight), []);
    const five = lastFiveSeason(msu, nights, { "cbb-150": "DUKE", "cbb-153": "UNC" }, 5);
    expect(five.games.map((row) => row.date)).toEqual(["2026-12-01", "2026-11-25", "2026-11-20", "2026-11-15", "2026-11-10"]);
    expect(five.games[0]?.result).toBe("win");
    expect(five.rank).toBe(5);
  });
});

describe("collegeTeamResearch", () => {
  const first = game("2026-11-10", duke, msu, 70, 80, { neutral: false });
  const second = game("2026-11-20", msu, unc, 60, 75, { neutral: false });
  const third = game("2026-12-01", duke, msu, 65, 70, { neutral: true });
  const last = game("2026-12-10", msu, unc, 88, 80, { neutral: false });
  const tie = game("2026-12-12", duke, msu, 70, 70, { neutral: false });
  const blankScore = game("2026-12-14", msu, unc, 0, 0, { status: "final", neutral: false });
  const upcoming = game("2026-12-20", duke, msu, null, null, { status: "scheduled", neutral: false });
  const schedule = [first, second, third, last, tie, blankScore, upcoming];
  const logs = [
    box("g1", "2026-11-10", { pts: 20, reb: 5, ast: 3, fg3m: 2 }),
    box("g1", "2026-11-10", { pts: 10, reb: 4, ast: 2, fg3m: 1 }),
    box("g2", "2026-11-20", { pts: 18, reb: 6, ast: 4, fg3m: 1 }),
    box("g3", "2026-12-01", { pts: 22, reb: 7, ast: 5, fg3m: 3 }),
    box("g4", "2026-12-10", { pts: 24, reb: 8, ast: 6, fg3m: 2 }),
  ];
  const nights = clubNights(msu.id, schedule.map(toScheduleNight), collegeTeamBoxLines(msu, schedule, logs));
  const abbr = { "cbb-150": "DUKE", "cbb-153": "UNC" };

  it("counts season figures, Top 25 and venue splits through the last final", () => {
    const view = collegeTeamResearch({ team: msu, schedule, logs, polls, nights, abbr });
    expect(view.rank).toBe(5);
    expect(view.figures.pts).toEqual({ value: (80 + 60 + 70 + 88) / 4, games: 4 });
    expect(view.figures.reb.value).toBe((9 + 6 + 7 + 8) / 4);
    expect(view.top25.tiles.overall).toEqual({ wins: 3, losses: 1 });
    expect(view.top25.tiles.top25).toEqual({ wins: 2, losses: 0 });
    expect(view.splits.home).toEqual({ wins: 1, losses: 0 });
    expect(view.splits.road).toEqual({ wins: 1, losses: 1 });
    expect(view.splits.neutral).toEqual({ wins: 1, losses: 0 });
    expect(view.lastFive.games.map((row) => row.date)).toEqual(["2026-12-10", "2026-12-01", "2026-11-20", "2026-11-10"]);
  });

  it("leaves box figures blank when the club has no saved box, and keeps score figures", () => {
    const emptyNights = clubNights(msu.id, schedule.map(toScheduleNight), []);
    const view = collegeTeamResearch({ team: msu, schedule, logs: null, polls, nights: emptyNights, abbr });
    expect(view.figures.pts.value).toBe((80 + 60 + 70 + 88) / 4);
    expect(view.figures.reb).toEqual({ value: null, games: 0 });
    expect(view.figures.ast).toEqual({ value: null, games: 0 });
    expect(view.figures.fg3m).toEqual({ value: null, games: 0 });
  });

  it("leaves a figure blank below three games", () => {
    const short = [first, second];
    const shortNights = clubNights(msu.id, short.map(toScheduleNight), []);
    const view = collegeTeamResearch({ team: msu, schedule: short, logs: null, polls, nights: shortNights, abbr });
    expect(view.figures.pts).toEqual({ value: null, games: 2 });
  });
});
