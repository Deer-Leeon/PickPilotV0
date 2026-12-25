import { withRecordsBefore } from "@/lib/research/recordsBeforeTip";
import { apRankBefore } from "@/lib/research/studio/mockupTop25";
import { savedCbbConference, uniqueSavedCbbGames, type SavedCbbGame, type SavedCbbOdds, type SavedCbbPoll, type SavedCbbStanding, type SavedCbbTeam } from "./fixtures/cbb/savedCbb";
import type { Game, GameTeam, Team } from "./types";

/** The saved college rows a Studio schedule is built from. Plays stay out. Polls are optional so a gallery load can skip ranks. */
export interface CbbScheduleSave {
  teams: readonly SavedCbbTeam[];
  games: readonly SavedCbbGame[];
  odds: readonly SavedCbbOdds[];
  openingOdds: readonly SavedCbbOdds[];
  polls?: readonly SavedCbbPoll[];
  standings?: readonly SavedCbbStanding[];
}

/** A saved ESPN team, as Studio names it. */
export function cbbTeam(row: SavedCbbTeam): Team {
  return {
    id: `cbb-${row.id}`,
    leagueId: "cbb",
    abbr: row.abbr,
    city: row.city,
    nickname: row.nickname,
    fullName: row.fullName,
    color: row.color,
    logoKey: `cbb:${row.id}`,
    venue: null,
    ...(row.conference ? { conference: row.conference } : {}),
  };
}

/** A college final saved as 0–0 has no score. Basketball does not finish that way. */
export function cbbFinalScored(game: SavedCbbGame): game is SavedCbbGame & { awayScore: number; homeScore: number } {
  return game.status === "final" && game.awayScore !== null && game.homeScore !== null && !(game.awayScore === 0 && game.homeScore === 0);
}

function gameVenue(row: SavedCbbGame, home: Team): Game["venue"] {
  const saved = row.venue;
  if (saved?.city) {
    return {
      name: saved.name || saved.city,
      city: saved.city,
      ...(saved.state ? { state: saved.state } : {}),
    };
  }
  return { name: home.city, city: home.city };
}

function shownScore(game: SavedCbbGame, side: "away" | "home"): number | null {
  const score = side === "away" ? game.awayScore : game.homeScore;
  if (score === null) return null;
  if (game.status === "live") return score;
  return cbbFinalScored(game) ? score : null;
}

function posted(price: number | null): number {
  if (price === null || price === 0 || Math.abs(price) >= 100_000) return 0;
  return price;
}

function marketsFromOdds(row: SavedCbbOdds): Game["markets"] {
  const side = (line: number | null, price: number) => ({ line, price, book: row.book, isBest: false });
  const moneyAway = posted(row.moneyline.away.price);
  const spreadAway = posted(row.spread.away.price);
  const totalOver = posted(row.total.over.price);
  if (moneyAway === 0 && spreadAway === 0 && totalOver === 0) return null;
  return {
    spread: {
      away: side(row.spread.away.line, spreadAway),
      home: side(row.spread.home.line, posted(row.spread.home.price)),
    },
    moneyline: {
      away: side(null, moneyAway),
      home: side(null, posted(row.moneyline.home.price)),
    },
    total: {
      over: side(row.total.over.line, totalOver),
      under: side(row.total.under.line, posted(row.total.under.price)),
    },
  };
}

/** Studio game id: the two club ids, the same shape NBA uses. */
export function cbbGameId(game: SavedCbbGame, teams: ReadonlyMap<string, Team>): string {
  const away = teams.get(game.away);
  const home = teams.get(game.home);
  return `${away?.id ?? game.away}-${home?.id ?? game.home}`;
}

/**
 * The saved college schedule as Studio games. A game whose club is missing is
 * left out. Each club's record counts its saved finals from earlier nights.
 * A missing line stays null.
 */
function rankedSide(team: Team, savedId: string, game: SavedCbbGame, score: number | null, polls: readonly SavedCbbPoll[]): GameTeam {
  const rank = polls.length > 0 ? apRankBefore(polls, savedId, game.startsAt) : null;
  return {
    team,
    record: { wins: 0, losses: 0 },
    score,
    ...(rank !== null ? { rank } : {}),
  };
}

export function cbbGames(saved: CbbScheduleSave): Game[] {
  const standings = saved.standings ?? [];
  const teams = new Map(saved.teams.map((row) => [row.id, cbbTeam({ ...row, conference: savedCbbConference(row, standings) })]));
  const latest = new Map(saved.odds.map((row) => [row.gameId, row]));
  const opening = new Map(saved.openingOdds.map((row) => [row.gameId, row]));
  const polls = saved.polls ?? [];
  const games = uniqueSavedCbbGames(saved.games).flatMap((row): Game[] => {
    const away = teams.get(row.away);
    const home = teams.get(row.home);
    if (!away || !home) return [];
    const latestRow = latest.get(row.id) ?? opening.get(row.id) ?? null;
    const openRow = opening.get(row.id) ?? null;
    const markets = latestRow ? marketsFromOdds(latestRow) : null;
    return [
      {
        id: cbbGameId(row, teams),
        leagueId: "cbb",
        date: row.date,
        startsAt: row.startsAt,
        status: row.status,
        network: "",
        venue: gameVenue(row, home),
        away: rankedSide(away, row.away, row, shownScore(row, "away"), polls),
        home: rankedSide(home, row.home, row, shownScore(row, "home"), polls),
        markets,
        openMarkets: openRow ? marketsFromOdds(openRow) : null,
        ...(markets ? { lineFeed: "odds" as const } : {}),
        ...(row.neutral === true || row.neutral === false ? { neutral: row.neutral } : {}),
      },
    ];
  });
  return withRecordsBefore(games);
}
