import type { Game, Team } from "@/data/types";
import { venuePoints, venueSplits, type MockupSplitsClub, type SplitGame } from "./mockupSplits";
import { apRankBefore, top25Record, top25Tiles, type MockupTop25Club, type Top25Game, type Top25Poll } from "./mockupTop25";

/** After every saved tip, so a Team sample can keep this season's last final. */
export const COLLEGE_SEASON_END = "9999-12-31T00:00:00Z";

export function collegeEspn(team: Team): string {
  return team.id.replace(/^cbb-/, "");
}

/** A decided final. A tie and a missing score stay out. College 0–0 is already a missing score. */
export function collegeScored(game: Game): game is Game & { away: { score: number }; home: { score: number } } {
  return game.status === "final" && typeof game.away.score === "number" && typeof game.home.score === "number" && game.away.score !== game.home.score;
}

function tippedBefore(game: Game, before: Game): boolean {
  if (game.date < before.date) return true;
  return game.date === before.date && game.startsAt < before.startsAt;
}

/** This club's decided finals. Pass `before` to keep only games that tipped earlier. */
export function collegeClubFinals(team: Team, schedule: readonly Game[], before?: Game): Game[] {
  return schedule.filter(
    (game) => collegeScored(game) && (before === undefined || tippedBefore(game, before)) && (game.away.team.id === team.id || game.home.team.id === team.id),
  );
}

export function collegeLatestFinal(team: Team, schedule: readonly Game[], before: Game): Game | null {
  const finals = collegeClubFinals(team, schedule, before);
  return [...finals].sort((a, b) => a.date.localeCompare(b.date) || a.startsAt.localeCompare(b.startsAt)).at(-1) ?? null;
}

export function collegeRankBefore(team: Team, polls: readonly Top25Poll[], startsAt: string): number | null {
  return apRankBefore(polls, collegeEspn(team), startsAt);
}

export function collegeTop25Games(team: Team, finals: readonly Game[]): Top25Game[] {
  return finals.map((game) => {
    const atHome = game.home.team.id === team.id;
    const opponent = atHome ? game.away.team : game.home.team;
    return {
      id: game.id,
      date: game.date,
      startsAt: game.startsAt,
      opponentId: collegeEspn(opponent),
      opponentAbbr: opponent.abbr,
      opponentName: opponent.nickname,
      score: atHome ? game.home.score! : game.away.score!,
      opponentScore: atHome ? game.away.score! : game.home.score!,
    };
  });
}

export function collegeTop25Club(team: Team, finals: readonly Game[], polls: readonly Top25Poll[], beforeTip: string, rank: number | null): MockupTop25Club {
  const games = collegeTop25Games(team, finals);
  const record = top25Record(games.filter((game) => game.startsAt < beforeTip), polls);
  return {
    team,
    rank,
    tiles: top25Tiles(games, polls, beforeTip),
    games: record?.games.map((row) => ({ opponentAbbr: row.opponentAbbr, opponentName: row.opponentName, rank: row.rank, score: row.score, opponentScore: row.opponentScore })) ?? [],
  };
}

export function collegeSplitGames(team: Team, finals: readonly Game[]): SplitGame[] {
  return finals.map((game) => {
    const atHome = game.home.team.id === team.id;
    return {
      atHome,
      neutral: game.neutral ?? null,
      score: atHome ? game.home.score! : game.away.score!,
      opponentScore: atHome ? game.away.score! : game.home.score!,
    };
  });
}

export function collegeSplitsClub(team: Team, finals: readonly Game[], rank: number | null): MockupSplitsClub {
  const games = collegeSplitGames(team, finals);
  return { team, rank, ...venueSplits(games), points: venuePoints(games) };
}
