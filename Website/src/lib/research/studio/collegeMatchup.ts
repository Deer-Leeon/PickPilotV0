import type { Game, Team } from "@/data/types";
import type { CastLine } from "./mockupCast";
import {
  clubFigures,
  collegeStarters,
  openingFloor,
  starterSamples,
  type CollegeBoxRow,
  type CollegeFinal,
  type CollegeLineupClub,
  type CollegeStarterGame,
  type MockupCbbLineups,
} from "./collegeLineups";
import { benchSplit, type BenchLine, type MockupBench, type MockupBenchClub } from "./mockupBench";
import type { LivePlay, MockupLive } from "./mockupLive";
import { venuePoints, venueSplits, type MockupSplits, type MockupSplitsClub, type SplitGame } from "./mockupSplits";
import { apRankBefore, top25Record, top25Tiles, type MockupTop25, type MockupTop25Club, type Top25Game, type Top25Poll } from "./mockupTop25";
import { usageClub, type MockupUsage, type MockupUsageClub } from "./mockupUsage";
import { enrichCbbPlays } from "./collegeTape";

/** One saved college box row the Matchup cards read. */
export interface CollegeMatchupBox {
  gameId: string;
  date: string;
  team: string;
  playerId: string;
  name: string;
  position: string;
  min: number | null;
  pts: number | null;
  reb: number | null;
  ast: number | null;
  fg3m: number | null;
  fga: number | null;
  starter: boolean | null;
}

export interface CollegeMatchupTape {
  gameId: string;
  date: string;
  awayHalves: number[] | null;
  homeHalves: number[] | null;
  plays: readonly (LivePlay & { participants?: readonly number[] })[];
}

export interface CollegeMatchupResearch {
  gameId: string;
  usage: MockupUsage;
  top25: MockupTop25;
  splits: MockupSplits;
  bench: MockupBench;
  lineups: MockupCbbLineups;
  live: MockupLive | null;
  halves: { away: number[] | null; home: number[] | null } | null;
}

function espn(team: Team): string {
  return team.id.replace(/^cbb-/, "");
}

function scored(game: Game): game is Game & { away: { score: number }; home: { score: number } } {
  return game.status === "final" && typeof game.away.score === "number" && typeof game.home.score === "number" && game.away.score !== game.home.score;
}

function tippedBefore(game: Game, before: Game): boolean {
  if (game.date < before.date) return true;
  return game.date === before.date && game.startsAt < before.startsAt;
}

function clubFinals(team: Team, schedule: readonly Game[], before: Game): Game[] {
  return schedule.filter((game) => scored(game) && tippedBefore(game, before) && (game.away.team.id === team.id || game.home.team.id === team.id));
}

function latestFinal(team: Team, schedule: readonly Game[], before: Game): Game | null {
  const finals = clubFinals(team, schedule, before);
  return [...finals].sort((a, b) => a.date.localeCompare(b.date) || a.startsAt.localeCompare(b.startsAt)).at(-1) ?? null;
}

function rankOf(team: Team, polls: readonly Top25Poll[], startsAt: string): number | null {
  return apRankBefore(polls, espn(team), startsAt);
}

function withRank<T extends { team: Team }>(club: T, polls: readonly Top25Poll[], startsAt: string): T {
  return { ...club, rank: rankOf(club.team, polls, startsAt) };
}

function played(row: CollegeMatchupBox): boolean {
  return row.min !== null && row.min > 0;
}

function asBox(row: CollegeMatchupBox): CollegeBoxRow {
  return {
    gameId: row.gameId,
    playerId: row.playerId,
    name: row.name,
    position: row.position,
    min: row.min,
    pts: row.pts,
    reb: row.reb,
    ast: row.ast,
    fg3m: row.fg3m,
    starter: row.starter,
  };
}

function asBench(row: CollegeMatchupBox): BenchLine {
  return { name: row.name, min: row.min, pts: row.pts, reb: row.reb, ast: row.ast, starter: row.starter };
}

/** Box rows from finals before tip. A club with no saved box has no lines. */
function castLines(team: Team, logs: readonly CollegeMatchupBox[] | null, finals: readonly Game[]): CastLine[] {
  if (!logs) return [];
  const dates = new Set(finals.map((game) => game.date));
  return logs.flatMap((row): CastLine[] => {
    if (row.team !== espn(team) || !dates.has(row.date) || !played(row) || row.pts === null || row.reb === null || row.ast === null) return [];
    return [
      {
        id: `cbb-${row.playerId}`,
        name: row.name,
        team: team.abbr,
        position: row.position,
        date: row.date,
        pts: row.pts,
        reb: row.reb,
        ast: row.ast,
        fg3m: row.fg3m,
        fga: row.fga,
      },
    ];
  });
}

function usageFor(team: Team, logs: readonly CollegeMatchupBox[] | null, finals: readonly Game[], polls: readonly Top25Poll[], startsAt: string): MockupUsageClub {
  return withRank({ ...usageClub(team, castLines(team, logs, finals)), saved: logs !== null }, polls, startsAt);
}

function top25Games(team: Team, schedule: readonly Game[], before: Game): Top25Game[] {
  return clubFinals(team, schedule, before).map((game) => {
    const atHome = game.home.team.id === team.id;
    const opponent = atHome ? game.away.team : game.home.team;
    return {
      id: game.id,
      date: game.date,
      startsAt: game.startsAt,
      opponentId: espn(opponent),
      opponentAbbr: opponent.abbr,
      opponentName: opponent.nickname,
      score: atHome ? game.home.score! : game.away.score!,
      opponentScore: atHome ? game.away.score! : game.home.score!,
    };
  });
}

function top25Club(team: Team, schedule: readonly Game[], match: Game, polls: readonly Top25Poll[]): MockupTop25Club {
  const finals = top25Games(team, schedule, match);
  const record = top25Record(finals, polls);
  return {
    team,
    rank: rankOf(team, polls, match.startsAt),
    tiles: top25Tiles(finals, polls, match.startsAt),
    games: record?.games.map((row) => ({ opponentAbbr: row.opponentAbbr, opponentName: row.opponentName, rank: row.rank, score: row.score, opponentScore: row.opponentScore })) ?? [],
  };
}

function splitGames(team: Team, schedule: readonly Game[], before: Game): SplitGame[] {
  return clubFinals(team, schedule, before).map((game) => {
    const atHome = game.home.team.id === team.id;
    return {
      atHome,
      neutral: game.neutral ?? null,
      score: atHome ? game.home.score! : game.away.score!,
      opponentScore: atHome ? game.away.score! : game.home.score!,
    };
  });
}

function splitsClub(team: Team, schedule: readonly Game[], match: Game, polls: readonly Top25Poll[]): MockupSplitsClub {
  const finals = splitGames(team, schedule, match);
  return { team, rank: rankOf(team, polls, match.startsAt), ...venueSplits(finals), points: venuePoints(finals) };
}

function rowsForGame(logs: readonly CollegeMatchupBox[] | null, game: Game, team: Team): CollegeMatchupBox[] {
  if (!logs) return [];
  return logs.filter((row) => row.team === espn(team) && row.date === game.date);
}

function tapeNames(tape: CollegeMatchupTape | null, team: Team): string[] | null {
  if (!tape || tape.plays.length === 0) return null;
  return openingFloor(tape.plays, team.abbr);
}

function markTapeStarters(rows: readonly CollegeMatchupBox[], names: readonly string[] | null): CollegeMatchupBox[] {
  if (!names) return [...rows];
  return rows.map((row) => ({ ...row, starter: names.some((name) => row.name === name) ? true : row.starter }));
}

function benchClub(
  team: Team,
  game: Game,
  logs: readonly CollegeMatchupBox[] | null,
  tape: CollegeMatchupTape | null,
  polls: readonly Top25Poll[],
  tip: string,
): MockupBenchClub | null {
  const rows = rowsForGame(logs, game, team);
  if (rows.length === 0) return null;
  const names = rows.some((row) => row.starter === true) ? null : tapeNames(tape, team);
  const split = benchSplit(markTapeStarters(rows, names).map(asBench));
  if (!split) return null;
  const startersFrom = rows.some((row) => row.starter === true) ? "flag" : names && split.startersFrom === "flag" ? "tape" : split.startersFrom;
  return { ...split, startersFrom, team, rank: rankOf(team, polls, tip) };
}

function lineupClub(
  team: Team,
  opponent: Team,
  game: Game,
  logs: readonly CollegeMatchupBox[] | null,
  tape: CollegeMatchupTape | null,
  schedule: readonly Game[],
): CollegeLineupClub | null {
  if (!logs) return null;
  const rows = logs.filter((row) => row.team === espn(team)).map(asBox);
  const gameRows = rowsForGame(logs, game, team).map(asBox);
  if (gameRows.length === 0) return null;
  const named = collegeStarters(gameRows, tapeNames(tape, team));
  const playedFinals = clubFinals(team, schedule, game);
  // clubFigures keys box rows by saved game id. Map each earlier final's date onto those ids.
  const byDate = new Map(logs.filter((row) => row.team === espn(team)).map((row) => [row.date, row.gameId]));
  const keyedFinals: CollegeFinal[] = playedFinals.map((row) => {
    const atHome = row.home.team.id === team.id;
    return {
      gameId: byDate.get(row.date) ?? row.id,
      startsAt: row.startsAt,
      score: atHome ? row.home.score! : row.away.score!,
      opponentScore: atHome ? row.away.score! : row.home.score!,
    };
  });
  const starterGames: CollegeStarterGame[] = playedFinals.map((row) => ({
    gameId: byDate.get(row.date) ?? row.id,
    startsAt: row.startsAt,
    opponentAbbr: (row.home.team.id === team.id ? row.away.team : row.home.team).abbr,
  }));
  return {
    team,
    starters: (named?.starters ?? []).map((starter) => ({
      ...starter,
      samples: starterSamples(starter.player.id.replace(/^cbb-/, ""), rows, starterGames, game.startsAt, opponent.abbr),
    })),
    figures: clubFigures(keyedFinals, rows, game.startsAt),
    startersFrom: named?.from ?? null,
  };
}

function chosenFinal(game: Game, team: Team, logs: readonly CollegeMatchupBox[] | null, schedule: readonly Game[]): Game | null {
  if (game.status === "final" && rowsForGame(logs, game, team).length > 0) return game;
  return latestFinal(team, schedule, game);
}

function toLivePlay(play: CollegeMatchupTape["plays"][number]): LivePlay {
  return {
    order: play.order,
    type: play.type,
    text: play.text,
    homeScore: play.homeScore,
    awayScore: play.awayScore,
    period: play.period,
    clock: play.clock,
    scoring: play.scoring,
    shooting: play.shooting,
    scoreValue: play.scoreValue,
    pointsAttempted: play.pointsAttempted,
    team: play.team,
    x: play.x,
    y: play.y,
    names: [...play.names],
  };
}

function liveOf(game: Game, tape: CollegeMatchupTape | null, awayLogs: readonly CollegeMatchupBox[] | null, homeLogs: readonly CollegeMatchupBox[] | null): MockupLive | null {
  if (game.status !== "final") return null;
  const base = {
    playerId: "",
    playerName: "",
    teamAbbr: game.away.team.abbr,
    periods: "halves" as const,
    spotsSaved: false,
    headshots: [] as const,
    game: { date: game.date, away: game.away.team, home: game.home.team },
  };
  if (!tape || tape.plays.length === 0) return { ...base, plays: null, missing: "no-plays", rosters: null };
  const roster = (team: Team, logs: readonly CollegeMatchupBox[] | null) => {
    const rows = rowsForGame(logs, game, team);
    const named = collegeStarters(rows.map(asBox), tapeNames(tape, team));
    const starters = new Set((named?.starters ?? []).map((entry) => entry.player.name));
    return rows.map((row) => ({ name: row.name, starter: row.starter === true || [...starters].some((name) => name === row.name) }));
  };
  const away = roster(game.away.team, awayLogs);
  const home = roster(game.home.team, homeLogs);
  const rosters = away.some((row) => row.starter) || home.some((row) => row.starter) ? { away, home } : null;
  return { ...base, plays: tape.plays.map(toLivePlay), missing: null, rosters };
}

/**
 * College Matchup research for the opened game. Scoring share, Top 25 and
 * Venue splits look backward from tip. Bench and Lineups use this final when
 * it has a box, otherwise each club's latest final before tip.
 */
export function collegeMatchupResearch(input: {
  game: Game;
  schedule: readonly Game[];
  awayLogs: readonly CollegeMatchupBox[] | null;
  homeLogs: readonly CollegeMatchupBox[] | null;
  tape: CollegeMatchupTape | null;
  awayTape: CollegeMatchupTape | null;
  homeTape: CollegeMatchupTape | null;
  polls: readonly Top25Poll[];
}): CollegeMatchupResearch {
  const { game, schedule, awayLogs, homeLogs, polls } = input;
  const rosterOn = (date: string) => [...(awayLogs ?? []), ...(homeLogs ?? [])].filter((row) => row.date === date).map((row) => row.name);
  const filled = (tape: CollegeMatchupTape | null) => (tape ? { ...tape, plays: enrichCbbPlays(tape.plays, rosterOn(tape.date)) } : null);
  const tape = filled(input.tape);
  const awayTape = filled(input.awayTape);
  const homeTape = filled(input.homeTape);
  const awayFinals = clubFinals(game.away.team, schedule, game);
  const homeFinals = clubFinals(game.home.team, schedule, game);
  const awayBenchGame = chosenFinal(game, game.away.team, awayLogs, schedule);
  const homeBenchGame = chosenFinal(game, game.home.team, homeLogs, schedule);
  const benchDate = awayBenchGame?.date ?? homeBenchGame?.date ?? null;
  const lineupDate = awayBenchGame?.date ?? homeBenchGame?.date ?? null;
  return {
    gameId: game.id,
    usage: {
      playerId: "",
      away: usageFor(game.away.team, awayLogs, awayFinals, polls, game.startsAt),
      home: usageFor(game.home.team, homeLogs, homeFinals, polls, game.startsAt),
      side: "away",
      gameDate: game.date,
    },
    top25: {
      playerId: "",
      away: top25Club(game.away.team, schedule, game, polls),
      home: top25Club(game.home.team, schedule, game, polls),
      side: "away",
      gameDate: game.date,
    },
    splits: {
      playerId: "",
      away: splitsClub(game.away.team, schedule, game, polls),
      home: splitsClub(game.home.team, schedule, game, polls),
      side: "away",
      gameDate: game.date,
      neutral: game.neutral ?? null,
    },
    bench: {
      playerId: "",
      away: awayBenchGame ? benchClub(game.away.team, awayBenchGame, awayLogs, awayBenchGame.id === game.id ? tape : awayTape, polls, game.startsAt) : null,
      home: homeBenchGame ? benchClub(game.home.team, homeBenchGame, homeLogs, homeBenchGame.id === game.id ? tape : homeTape, polls, game.startsAt) : null,
      side: "away",
      gameDate: benchDate,
    },
    lineups: {
      playerId: "",
      away: awayBenchGame ? lineupClub(game.away.team, game.home.team, awayBenchGame, awayLogs, awayBenchGame.id === game.id ? tape : awayTape, schedule) : null,
      home: homeBenchGame ? lineupClub(game.home.team, game.away.team, homeBenchGame, homeLogs, homeBenchGame.id === game.id ? tape : homeTape, schedule) : null,
      side: "away",
      gameDate: lineupDate,
    },
    live: liveOf(game, tape, awayLogs, homeLogs),
    halves: tape ? { away: tape.awayHalves, home: tape.homeHalves } : null,
  };
}
