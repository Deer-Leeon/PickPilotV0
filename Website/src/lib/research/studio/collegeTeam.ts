import type { Game, Team } from "@/data/types";
import { DEFAULT_SEASON, seasonOfDate } from "@/lib/season";
import { teamMark, type TeamBoxLine, type TeamNight } from "@/lib/research/team/teamLog";
import {
  COLLEGE_SEASON_END,
  collegeClubFinals,
  collegeEspn,
  collegeSplitsClub,
  collegeTop25Club,
} from "./collegeClub";
import { clubFigures, type CollegeBoxRow, type CollegeClubFigures, type CollegeFinal } from "./collegeLineups";
import { coverRecord, type MockupLastFiveClub } from "./mockupLastFive";
import type { MockupSplitsClub } from "./mockupSplits";
import { latestApRank, type MockupTop25Club, type Top25Poll } from "./mockupTop25";

const LAST_FIVE = 5;

/** One saved college box row the Team page reads. */
export interface CollegeTeamBox {
  gameId: string;
  date: string;
  team: string;
  min: number | null;
  pts: number | null;
  reb: number | null;
  ast: number | null;
  fg3m: number | null;
}

export interface CollegeTeamView {
  rank: number | null;
  lastFive: MockupLastFiveClub;
  figures: CollegeClubFigures;
  top25: MockupTop25Club;
  splits: MockupSplitsClub;
}

function played(row: CollegeTeamBox): boolean {
  return row.min !== null && row.min > 0;
}

function asBox(row: CollegeTeamBox): CollegeBoxRow {
  return {
    gameId: row.gameId,
    playerId: "",
    name: "",
    position: "",
    min: row.min,
    pts: row.pts,
    reb: row.reb,
    ast: row.ast,
    fg3m: row.fg3m,
    starter: null,
  };
}

function decided(night: TeamNight): boolean {
  return night.score !== null && night.opponentScore !== null && night.score !== night.opponentScore && seasonOfDate(night.date) === DEFAULT_SEASON;
}

/**
 * Points, rebounds and assists summed from this club's played box rows.
 * A game with no played rows, or a played row with a blank figure, is absent.
 */
export function collegeTeamBoxLines(team: Team, games: readonly Game[], logs: readonly CollegeTeamBox[] | null): TeamBoxLine[] {
  if (!logs) return [];
  const espn = collegeEspn(team);
  const byDate = new Map<string, CollegeTeamBox[]>();
  for (const row of logs) {
    if (row.team !== espn) continue;
    const list = byDate.get(row.date);
    if (list) list.push(row);
    else byDate.set(row.date, [row]);
  }
  const lines: TeamBoxLine[] = [];
  for (const game of games) {
    if (game.away.team.id !== team.id && game.home.team.id !== team.id) continue;
    const rows = (byDate.get(game.date) ?? []).filter(played);
    if (rows.length === 0) continue;
    let pts = 0;
    let reb = 0;
    let ast = 0;
    let blank = false;
    for (const row of rows) {
      if (row.pts === null || row.reb === null || row.ast === null) {
        blank = true;
        break;
      }
      pts += row.pts;
      reb += row.reb;
      ast += row.ast;
    }
    if (blank) continue;
    const atHome = game.home.team.id === team.id;
    lines.push({
      date: game.date,
      teamId: team.id,
      opponentId: atHome ? game.away.team.id : game.home.team.id,
      pts,
      reb,
      ast,
    });
  }
  return lines;
}

/** This season's five most recent decided finals, newest first, including the last game. */
export function lastFiveSeason(
  team: Team,
  nights: readonly TeamNight[],
  abbr: Readonly<Record<string, string>>,
  rank: number | null,
): MockupLastFiveClub {
  const games = nights.filter(decided).slice(-LAST_FIVE).reverse();
  return {
    team,
    rank,
    games: games.map((night) => ({
      id: night.id,
      date: night.date,
      opponentId: night.opponentId,
      opponentAbbr: abbr[night.opponentId] ?? night.opponentId.toUpperCase(),
      opponentLogoKey: null,
      atHome: night.atHome,
      score: night.score!,
      opponentScore: night.opponentScore!,
      result: night.score! > night.opponentScore! ? "win" : "loss",
      spread: night.spread,
      mark: teamMark(night, "spread"),
    })),
    record: coverRecord(games),
  };
}

function keyedFinals(team: Team, finals: readonly Game[], logs: readonly CollegeTeamBox[] | null): CollegeFinal[] {
  const byDate = new Map((logs ?? []).filter((row) => row.team === collegeEspn(team)).map((row) => [row.date, row.gameId]));
  return finals.map((game) => {
    const atHome = game.home.team.id === team.id;
    return {
      gameId: byDate.get(game.date) ?? game.id,
      startsAt: game.startsAt,
      score: atHome ? game.home.score! : game.away.score!,
      opponentScore: atHome ? game.away.score! : game.home.score!,
    };
  });
}

/**
 * One club's Team page figures. Samples are this season's decided finals,
 * including the last game. A missing box leaves the box figures blank.
 */
export function collegeTeamResearch(input: {
  team: Team;
  schedule: readonly Game[];
  logs: readonly CollegeTeamBox[] | null;
  polls: readonly Top25Poll[];
  nights: readonly TeamNight[];
  abbr: Readonly<Record<string, string>>;
}): CollegeTeamView {
  const { team, schedule, logs, polls, nights, abbr } = input;
  const rank = latestApRank(polls, collegeEspn(team));
  const finals = collegeClubFinals(team, schedule);
  const rows = (logs ?? []).filter((row) => row.team === collegeEspn(team)).map(asBox);
  return {
    rank,
    lastFive: lastFiveSeason(team, nights, abbr, rank),
    figures: clubFigures(keyedFinals(team, finals, logs), rows, COLLEGE_SEASON_END),
    top25: collegeTop25Club(team, finals, polls, COLLEGE_SEASON_END, rank),
    splits: collegeSplitsClub(team, finals, rank),
  };
}
