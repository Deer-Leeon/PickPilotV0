import type { Game, Team } from "../../types";
import { mockupCast, type CastLine, type MockupCastPlayer } from "@/lib/research/studio/mockupCast";
import { lastFiveClub, type MockupLastFive } from "@/lib/research/studio/mockupLastFive";
import { standingRecord, type MockupStandings } from "@/lib/research/studio/mockupStandings";
import { mockupOddsFromQuotes, type MockupLineQuote, type MockupOdds } from "@/lib/research/studio/mockupOdds";
import type { MockupWin } from "@/lib/research/studio/mockupWin";
import { withRecordsBefore } from "@/lib/research/recordsBeforeTip";
import { clubGame } from "@/lib/research/studio/teamHealth";
import { mockupRestFor, type MockupRest } from "@/lib/research/studio/teamRest";
import { benchSplit, type MockupBench } from "@/lib/research/studio/mockupBench";
import { apRankBefore, top25Record, top25Tiles, type MockupTop25, type MockupTop25Club } from "@/lib/research/studio/mockupTop25";
import { venuePoints, venueSplits, type MockupSplits, type MockupSplitsClub } from "@/lib/research/studio/mockupSplits";
import { clubNights, toScheduleNight } from "@/lib/research/team/teamLog";
import { clubFigures, starterSamples, startersOf, type CollegeLineupClub, type MockupCbbLineups } from "@/lib/research/studio/collegeLineups";
import type { LiveRosters } from "@/lib/research/studio/liveSummary";
import { usageClub, type MockupUsage } from "@/lib/research/studio/mockupUsage";
import type { LivePlay, MockupLive } from "@/lib/research/studio/mockupLive";
import clubsFile from "./clubs.json";
import teamsFile from "./teams.json";
import gamesFile from "./games.json";
import boxesFile from "./player-games.json";
import standingsFile from "./standings.json";
import pollsFile from "./polls.json";
import oddsFile from "./odds.json";
import openingFile from "./opening-odds.json";
import playsFile from "./plays.json";
import type {
  SavedCbbClubs,
  SavedCbbGame,
  SavedCbbOdds,
  SavedCbbPlayerGame,
  SavedCbbPlayGame,
  SavedCbbPoll,
  SavedCbbStanding,
  SavedCbbTeam,
} from "./savedCbb";
import type { SavedPlay } from "../nba/realPlays";

const clubs = clubsFile as SavedCbbClubs;
const savedTeams = teamsFile as SavedCbbTeam[];
const savedGames = gamesFile as SavedCbbGame[];
const savedBoxes = boxesFile as SavedCbbPlayerGame[];
const savedStandings = standingsFile as SavedCbbStanding[];
const savedPolls = pollsFile as SavedCbbPoll[];
const savedOdds = oddsFile as SavedCbbOdds[];
const savedOpening = openingFile as SavedCbbOdds[];
const savedPlays = playsFile as SavedCbbPlayGame[];

function teamOf(row: SavedCbbTeam): Team {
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
  };
}

const TEAMS = new Map(savedTeams.map((row) => [row.id, teamOf(row)]));
const TEAM_BY_ABBR = new Map([...TEAMS.values()].map((team) => [team.abbr, team]));

function posted(price: number | null): number {
  if (price === null || price === 0 || Math.abs(price) >= 100_000) return 0;
  return price;
}

function quoteOf(row: SavedCbbOdds): MockupLineQuote {
  return {
    book: row.book,
    spread: {
      away: { line: row.spread.away.line, price: posted(row.spread.away.price) },
      home: { line: row.spread.home.line, price: posted(row.spread.home.price) },
    },
    moneyline: {
      away: { line: null, price: posted(row.moneyline.away.price) },
      home: { line: null, price: posted(row.moneyline.home.price) },
    },
    total: {
      over: { line: row.total.over.line, price: posted(row.total.over.price) },
      under: { line: row.total.under.line, price: posted(row.total.under.price) },
    },
  };
}

function marketsFromQuote(quote: MockupLineQuote): Game["markets"] {
  const side = (line: number | null, price: number) => ({ line, price, book: quote.book, isBest: false });
  if (quote.moneyline.away.price === 0 && quote.spread.away.price === 0 && quote.total.over.price === 0) return null;
  return {
    spread: { away: side(quote.spread.away.line, quote.spread.away.price), home: side(quote.spread.home.line, quote.spread.home.price) },
    moneyline: { away: side(null, quote.moneyline.away.price), home: side(null, quote.moneyline.home.price) },
    total: { over: side(quote.total.over.line, quote.total.over.price), under: side(quote.total.under.line, quote.total.under.price) },
  };
}

function gameId(game: SavedCbbGame): string {
  const away = TEAMS.get(game.away);
  const home = TEAMS.get(game.home);
  return `${away?.id ?? game.away}-${home?.id ?? game.home}`;
}

/** The saved college schedule. Each club's record counts its saved finals from earlier nights. */
function loadGames(): Game[] {
  const latest = new Map(savedOdds.map((row) => [row.gameId, quoteOf(row)]));
  const opening = new Map(savedOpening.map((row) => [row.gameId, quoteOf(row)]));
  const games = savedGames.flatMap((row): Game[] => {
    const away = TEAMS.get(row.away);
    const home = TEAMS.get(row.home);
    if (!away || !home) return [];
    const latestQuote = latest.get(row.id) ?? opening.get(row.id) ?? null;
    const openQuote = opening.get(row.id) ?? null;
    return [
      {
        id: gameId(row),
        leagueId: "cbb" as const,
        date: row.date,
        startsAt: row.startsAt,
        status: row.status === "live" ? "live" : row.status,
        network: "",
        venue: { name: home.city, city: home.city },
        away: { team: away, record: { wins: 0, losses: 0 }, score: scored(row) ? row.awayScore : null },
        home: { team: home, record: { wins: 0, losses: 0 }, score: scored(row) ? row.homeScore : null },
        markets: latestQuote ? marketsFromQuote(latestQuote) : null,
        openMarkets: openQuote ? marketsFromQuote(openQuote) : null,
      },
    ];
  });
  return withRecordsBefore(games);
}

function played(min: number | null): boolean {
  return min !== null && min > 0;
}

/** Each played box-score row of the clubs `keep` accepts, as a cast line. A row with a blank count is left out. */
function castLines(keep: (row: SavedCbbPlayerGame) => boolean): CastLine[] {
  return savedBoxes.flatMap((row): CastLine[] => {
    if (!keep(row) || !played(row.min) || row.pts === null || row.reb === null || row.ast === null) return [];
    const team = TEAMS.get(row.team);
    if (!team) return [];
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
        fga: row.fga ?? null,
      },
    ];
  });
}

/** Five college leading scorers, ids prefixed so they cannot collide with NBA ids. */
export function loadMockupCbbCast(): MockupCastPlayer[] {
  const gallery = new Set(clubs.clubs);
  return mockupCast(castLines((row) => gallery.has(row.team))).map((club) => ({
    ...club,
    teamName: TEAM_BY_ABBR.get(club.teamAbbr)?.fullName ?? club.teamAbbr,
    headshotKey: null,
  }));
}

function matchupOf(teamAbbr: string, games: readonly Game[]): Game | null {
  return clubGame(games, (row) => row.away.team.abbr === teamAbbr || row.home.team.abbr === teamAbbr);
}

/** AP rank from the last poll published before tip. Poll ids are the saved ESPN ids. */
function rankBefore(team: Team, startsAt: string): number | null {
  return apRankBefore(savedPolls, team.id.replace(/^cbb-/, ""), startsAt);
}

function withRank<T extends { team: Team }>(club: T, startsAt: string): T {
  return { ...club, rank: rankBefore(club.team, startsAt) };
}

/** Both clubs' rest from the saved college schedule, before the same game the other tabs use. */
export function loadMockupCbbRest(): MockupRest[] {
  const games = loadGames();
  return loadMockupCbbCast().flatMap((player): MockupRest[] => {
    const team = TEAM_BY_ABBR.get(player.teamAbbr);
    if (!team) return [];
    const game = matchupOf(team.abbr, games);
    const rest = mockupRestFor(player.id, team, game, games);
    if (!game) return [rest];
    return [
      {
        ...rest,
        club: withRank(rest.club, game.startsAt),
        opponent: rest.opponent ? withRank(rest.opponent, game.startsAt) : null,
      },
    ];
  });
}

function hasMoneyline(game: Game): boolean {
  const away = game.markets?.moneyline.away.price ?? 0;
  const home = game.markets?.moneyline.home.price ?? 0;
  return away !== 0 && home !== 0;
}

export function loadMockupCbbWin(): MockupWin[] {
  const games = loadGames();
  return loadMockupCbbCast().flatMap((player): MockupWin[] => {
    const team = TEAM_BY_ABBR.get(player.teamAbbr);
    if (!team) return [];
    const game = clubGame(games, (row) => (row.away.team.abbr === team.abbr || row.home.team.abbr === team.abbr) && hasMoneyline(row));
    if (!game?.markets) return [{ playerId: player.id, away: null, home: null, side: null, gameDate: null }];
    return [
      {
        playerId: player.id,
        away: { team: game.away.team, price: game.markets.moneyline.away.price },
        home: { team: game.home.team, price: game.markets.moneyline.home.price },
        side: game.away.team.abbr === team.abbr ? "away" : "home",
        gameDate: game.date,
      },
    ];
  });
}

export function loadMockupCbbLastFive(): MockupLastFive[] {
  const games = loadGames();
  const nights = games.map(toScheduleNight);
  const abbr: Record<string, string> = {};
  const logos: Record<string, string | null> = {};
  for (const team of TEAMS.values()) {
    abbr[team.id] = team.abbr;
    logos[team.id] = team.logoKey;
  }
  return loadMockupCbbCast().flatMap((player): MockupLastFive[] => {
    const team = TEAM_BY_ABBR.get(player.teamAbbr);
    if (!team) return [];
    const game = matchupOf(team.abbr, games);
    if (!game) return [{ playerId: player.id, away: null, home: null, side: null, gameDate: null }];
    const before = { id: game.id, date: game.date, startsAt: game.startsAt };
    return [
      {
        playerId: player.id,
        away: withRank(lastFiveClub(game.away.team, clubNights(game.away.team.id, nights, []), before, abbr, logos), game.startsAt),
        home: withRank(lastFiveClub(game.home.team, clubNights(game.home.team.id, nights, []), before, abbr, logos), game.startsAt),
        side: game.away.team.abbr === team.abbr ? "away" : "home",
        gameDate: game.date,
      },
    ];
  });
}

export function loadMockupCbbStandings(): MockupStandings[] {
  const games = loadGames();
  const saved = new Map(savedStandings.map((row) => [row.team, row]));
  return loadMockupCbbCast().flatMap((player): MockupStandings[] => {
    const team = TEAM_BY_ABBR.get(player.teamAbbr);
    if (!team) return [];
    const game = matchupOf(team.abbr, games);
    if (!game) return [{ playerId: player.id, away: null, home: null, side: null, gameDate: null, tables: [] }];
    const club = (side: Team) => {
      const espnId = side.id.replace(/^cbb-/, "");
      const row = saved.get(espnId);
      const rank = rankBefore(side, game.startsAt);
      if (!row) return { team: side, rank, conference: side.leagueId === "cbb" ? savedTeams.find((item) => item.id === espnId)?.conference ?? null : null, conferenceRank: null, record: null, home: null, road: null };
      return {
        team: side,
        rank,
        conference: row.conference,
        conferenceRank: row.conferenceRank,
        record: standingRecord(row.wins, row.losses),
        home: row.home,
        road: row.road,
      };
    };
    return [
      {
        playerId: player.id,
        away: club(game.away.team),
        home: club(game.home.team),
        side: game.away.team.abbr === team.abbr ? "away" : "home",
        gameDate: game.date,
        tables: [],
      },
    ];
  });
}

export function loadMockupCbbOdds(): MockupOdds[] {
  const games = loadGames();
  const opens = new Map(savedOpening.map((row) => [row.gameId, quoteOf(row)]));
  const latests = new Map(savedOdds.map((row) => [row.gameId, quoteOf(row)]));
  const byKey = new Map(savedGames.map((row) => [`${row.date}|${gameId(row)}`, row.id]));
  return loadMockupCbbCast().flatMap((player): MockupOdds[] => {
    const team = TEAM_BY_ABBR.get(player.teamAbbr);
    if (!team) return [];
    const game = matchupOf(team.abbr, games);
    if (!game) return [{ playerId: player.id, away: null, home: null, side: null, gameDate: null, matchup: null, path: null, oneSave: false }];
    const savedId = byKey.get(`${game.date}|${game.id}`);
    const odds = mockupOddsFromQuotes(player.id, game.away, game.home, team.abbr, game.date, savedId ? (opens.get(savedId) ?? null) : null, savedId ? (latests.get(savedId) ?? null) : null);
    return [
      {
        ...odds,
        away: odds.away ? withRank(odds.away, game.startsAt) : null,
        home: odds.home ? withRank(odds.home, game.startsAt) : null,
      },
    ];
  });
}

function toLivePlay(play: SavedPlay): LivePlay {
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
    names: play.names,
  };
}

/** A college final saved as 0–0 has no score. Basketball does not finish that way. */
function scored(game: SavedCbbGame): game is SavedCbbGame & { awayScore: number; homeScore: number } {
  return game.status === "final" && game.awayScore !== null && game.homeScore !== null && !(game.awayScore === 0 && game.homeScore === 0);
}

function latestFinal(teamId: string): SavedCbbGame | null {
  const finals = savedGames.filter((game) => scored(game) && (game.away === teamId || game.home === teamId));
  return [...finals].sort((a, b) => b.date.localeCompare(a.date) || b.startsAt.localeCompare(a.startsAt))[0] ?? null;
}

/** Both clubs' box-score rows for the game, which mark the starters. Null when no row names a starter either way. */
function boxRosters(game: SavedCbbGame): LiveRosters | null {
  const rows = savedBoxes.filter((row) => row.gameId === game.id && row.starter !== null);
  if (rows.length === 0) return null;
  const side = (teamId: string) => rows.filter((row) => row.team === teamId).map((row) => ({ name: row.name, starter: row.starter === true }));
  return { away: side(game.away), home: side(game.home) };
}

export function loadMockupCbbLive(): MockupLive[] {
  const tapes = new Map(savedPlays.map((row) => [row.gameId, row]));
  return loadMockupCbbCast().map((player): MockupLive => {
    const team = TEAM_BY_ABBR.get(player.teamAbbr);
    const espnId = team?.id.replace(/^cbb-/, "") ?? "";
    const game = team ? latestFinal(espnId) : null;
    const away = game ? TEAMS.get(game.away) : null;
    const home = game ? TEAMS.get(game.home) : null;
    const base = { playerId: player.id, playerName: player.name, teamAbbr: player.teamAbbr, periods: "halves" as const, spotsSaved: false, headshots: [] as const };
    if (!game || !team || !away || !home) return { ...base, game: null, plays: null, missing: "no-game", rosters: null };
    const saved = tapes.get(game.id);
    const liveGame = { date: game.date, away, home };
    if (!saved || saved.plays.length === 0) return { ...base, game: liveGame, plays: null, missing: "no-plays", rosters: null };
    return { ...base, game: liveGame, plays: saved.plays.map(toLivePlay), missing: null, rosters: boxRosters(game) };
  });
}

export function loadMockupCbbBench(): MockupBench[] {
  return loadMockupCbbCast().flatMap((player): MockupBench[] => {
    const team = TEAM_BY_ABBR.get(player.teamAbbr);
    const espnId = team?.id.replace(/^cbb-/, "") ?? "";
    const game = team ? latestFinal(espnId) : null;
    if (!team || !game) return [{ playerId: player.id, away: null, home: null, side: null, gameDate: null }];
    const club = (id: string) => {
      const side = TEAMS.get(id);
      if (!side) return null;
      const split = benchSplit(savedBoxes.filter((row) => row.gameId === game.id && row.team === id));
      return split ? { ...split, team: side, rank: rankBefore(side, game.startsAt) } : null;
    };
    return [
      {
        playerId: player.id,
        away: club(game.away),
        home: club(game.home),
        side: game.away === espnId ? "away" : "home",
        gameDate: game.date,
      },
    ];
  });
}

/** Both clubs' starters in the latest final, with sample averages and per-game figures from the saved games before it. */
export function loadMockupCbbLineups(): MockupCbbLineups[] {
  return loadMockupCbbCast().flatMap((player): MockupCbbLineups[] => {
    const team = TEAM_BY_ABBR.get(player.teamAbbr);
    const espnId = team?.id.replace(/^cbb-/, "") ?? "";
    const game = team ? latestFinal(espnId) : null;
    if (!team || !game) return [{ playerId: player.id, away: null, home: null, side: null, gameDate: null }];
    const club = (id: string): CollegeLineupClub | null => {
      const side = TEAMS.get(id);
      if (!side) return null;
      const opponentId = id === game.away ? game.home : game.away;
      const opponentAbbr = TEAMS.get(opponentId)?.abbr ?? opponentId;
      const played = clubFinals(id);
      const finals = played.map((row) => ({ gameId: row.game.id, startsAt: row.game.startsAt, score: row.score, opponentScore: row.opponentScore }));
      const starterGames = played.map((row) => ({
        gameId: row.game.id,
        startsAt: row.game.startsAt,
        opponentAbbr: TEAMS.get(row.opponentId)?.abbr ?? row.opponentId,
      }));
      const rows = savedBoxes.filter((row) => row.team === id);
      return {
        team: side,
        starters: startersOf(rows.filter((row) => row.gameId === game.id)).map((starter) => ({
          ...starter,
          samples: starterSamples(starter.player.id.replace(/^cbb-/, ""), rows, starterGames, game.startsAt, opponentAbbr),
        })),
        figures: clubFigures(finals, rows, game.startsAt),
      };
    };
    return [
      {
        playerId: player.id,
        away: club(game.away),
        home: club(game.home),
        side: game.away === espnId ? "away" : "home",
        gameDate: game.date,
      },
    ];
  });
}

/** Both clubs in the next game, each over its saved season, for the side-by-side donut. */
export function loadMockupCbbUsage(): MockupUsage[] {
  const games = loadGames();
  return loadMockupCbbCast().flatMap((player): MockupUsage[] => {
    const team = TEAM_BY_ABBR.get(player.teamAbbr);
    if (!team) return [];
    const game = matchupOf(team.abbr, games);
    if (!game) return [{ playerId: player.id, away: null, home: null, side: null, gameDate: null }];
    const club = (side: Team) => {
      const espnId = side.id.replace(/^cbb-/, "");
      return withRank(usageClub(side, castLines((row) => row.team === espnId)), game.startsAt);
    };
    return [
      {
        playerId: player.id,
        away: club(game.away.team),
        home: club(game.home.team),
        side: game.away.team.abbr === team.abbr ? "away" : "home",
        gameDate: game.date,
      },
    ];
  });
}

function clubFinals(teamId: string): { game: SavedCbbGame; opponentId: string; score: number; opponentScore: number; atHome: boolean }[] {
  return savedGames.flatMap((game) => {
    if (!scored(game)) return [];
    if (game.away !== teamId && game.home !== teamId) return [];
    const atHome = game.home === teamId;
    return [
      {
        game,
        opponentId: atHome ? game.away : game.home,
        score: atHome ? game.homeScore : game.awayScore,
        opponentScore: atHome ? game.awayScore : game.homeScore,
        atHome,
      },
    ];
  });
}

export function loadMockupCbbTop25(): MockupTop25[] {
  const games = loadGames();
  return loadMockupCbbCast().flatMap((player): MockupTop25[] => {
    const team = TEAM_BY_ABBR.get(player.teamAbbr);
    if (!team) return [];
    const match = matchupOf(team.abbr, games);
    if (!match) return [{ playerId: player.id, away: null, home: null, side: null, gameDate: null }];
    const club = (side: Team): MockupTop25Club => {
      const espnId = side.id.replace(/^cbb-/, "");
      const finals = clubFinals(espnId)
        .filter((row) => row.game.startsAt < match.startsAt)
        .map((row) => {
          const opponent = TEAMS.get(row.opponentId);
          return {
            id: row.game.id,
            date: row.game.date,
            startsAt: row.game.startsAt,
            opponentId: row.opponentId,
            opponentAbbr: opponent?.abbr ?? row.opponentId,
            opponentName: opponent?.nickname ?? opponent?.fullName ?? row.opponentId,
            score: row.score,
            opponentScore: row.opponentScore,
          };
        });
      const record = top25Record(finals, savedPolls);
      return {
        team: side,
        rank: rankBefore(side, match.startsAt),
        tiles: top25Tiles(finals, savedPolls, match.startsAt),
        games: record?.games.map((row) => ({ opponentAbbr: row.opponentAbbr, opponentName: row.opponentName, rank: row.rank, score: row.score, opponentScore: row.opponentScore })) ?? [],
      };
    };
    return [
      {
        playerId: player.id,
        away: club(match.away.team),
        home: club(match.home.team),
        side: match.away.team.abbr === team.abbr ? "away" : "home",
        gameDate: match.date,
      },
    ];
  });
}

export function loadMockupCbbSplits(): MockupSplits[] {
  const games = loadGames();
  const flags = new Map(savedGames.map((row) => [`${row.date}|${gameId(row)}`, row.neutral]));
  return loadMockupCbbCast().flatMap((player): MockupSplits[] => {
    const team = TEAM_BY_ABBR.get(player.teamAbbr);
    if (!team) return [];
    const match = matchupOf(team.abbr, games);
    if (!match) return [{ playerId: player.id, away: null, home: null, side: null, gameDate: null, neutral: null }];
    const club = (side: Team): MockupSplitsClub => {
      const espnId = side.id.replace(/^cbb-/, "");
      const finals = clubFinals(espnId).map((row) => ({
        atHome: row.atHome,
        neutral: row.game.neutral,
        score: row.score,
        opponentScore: row.opponentScore,
      }));
      return { team: side, rank: rankBefore(side, match.startsAt), ...venueSplits(finals), points: venuePoints(finals) };
    };
    return [
      {
        playerId: player.id,
        away: club(match.away.team),
        home: club(match.home.team),
        side: match.away.team.abbr === team.abbr ? "away" : "home",
        gameDate: match.date,
        neutral: flags.get(`${match.date}|${match.id}`) ?? null,
      },
    ];
  });
}
