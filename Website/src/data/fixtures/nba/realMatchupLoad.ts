import type { Game, InjuryReportEntry, RealMatchupSource, Team } from "../../types";
import { conferenceTables } from "@/lib/research/studio/conferenceTable";
import { mockupCast, type CastLine, type MockupCastPlayer } from "@/lib/research/studio/mockupCast";
import { lastFiveClub, type MockupLastFive } from "@/lib/research/studio/mockupLastFive";
import { mockupNight, type MockupNight } from "@/lib/research/studio/mockupNight";
import { standingRecord, type MockupStandingClub, type MockupStandings } from "@/lib/research/studio/mockupStandings";
import { mockupOddsFromQuotes, type MockupLineQuote, type MockupOdds } from "@/lib/research/studio/mockupOdds";
import type { MockupWin } from "@/lib/research/studio/mockupWin";
import { clubGame } from "@/lib/research/studio/teamHealth";
import { mockupRestFor, type MockupRest } from "@/lib/research/studio/teamRest";
import { clubNights, toScheduleNight } from "@/lib/research/team/teamLog";
import { DEFAULT_SEASON, type SeasonYear } from "@/lib/season";
import bdlLines from "./real-bdl-lines.json";
import savedLines from "./real-lines.json";
import type { SavedGameLine } from "./realLines";
import { loadRealGames } from "./realSchedule";
import injuries from "./real-injuries.json";
import lineups from "./real-lineups.json";
import logs from "./real-player-games.json";
import { headshotFor } from "./headshots";
import { buildRealMatchupSource, indexGoat, injuryEntry, type GoatIndex } from "./realMatchup";
import { played, type SavedInjuryReport, type SavedLineup, type SavedPlayerGame } from "./realGoat";
import { NBA_TEAMS } from "./teams";
import savedStandings from "./real-standings.json";
import type { SavedStanding } from "./realStandings";

let cached: GoatIndex | null = null;

export function loadGoatIndex(): GoatIndex {
  cached ??= indexGoat(lineups as SavedLineup[], logs as SavedPlayerGame[], injuries as SavedInjuryReport);
  return cached;
}

/** One roster per game, in the same order. Built once from the saved files. */
export function loadRealMatchupSources(games: readonly Game[]): RealMatchupSource[] {
  const index = loadGoatIndex();
  return games.map((game) => buildRealMatchupSource(game, index));
}

const injuriesByGames = new WeakMap<readonly Game[], { away: InjuryReportEntry[]; home: InjuryReportEntry[] }[]>();

/**
 * Injury chips for the Games board. Finals stay empty. Reads the saved report
 * and the box-score minutes, and not the props or shot files.
 */
export function loadScheduledInjuries(games: readonly Game[], season: SeasonYear = DEFAULT_SEASON): { away: InjuryReportEntry[]; home: InjuryReportEntry[] }[] {
  const saved = injuriesByGames.get(games);
  if (saved) return saved;
  const index = loadGoatIndex();
  const byTeam = new Map<string, InjuryReportEntry[]>();
  const forTeam = (team: Game["away"]["team"]) => {
    const hit = byTeam.get(team.id);
    if (hit) return hit;
    const entries = injuryCards(team, index, season);
    byTeam.set(team.id, entries);
    return entries;
  };
  const cards = games.map((game) =>
    game.status === "scheduled" ? { away: forTeam(game.away.team), home: forTeam(game.home.team) } : { away: [], home: [] },
  );
  injuriesByGames.set(games, cards);
  return cards;
}

/**
 * Five leading scorers on five clubs, from the saved 2026-27 box scores.
 * A game he missed stays out. The page does not call a vendor.
 */
export function loadMockupCast(): MockupCastPlayer[] {
  const index = loadGoatIndex();
  const lines: CastLine[] = [];
  const faces = new Map<string, string | null>();
  for (const [vendorId, games] of index.logs) {
    const id = index.slugs.get(vendorId);
    if (!id) continue;
    for (const row of games) {
      if (row.season !== DEFAULT_SEASON || !played(row.min)) continue;
      if (!faces.has(id)) faces.set(id, headshotFor(vendorId, row.name));
      lines.push({
        id,
        name: row.name,
        team: row.team,
        position: row.position,
        date: row.date,
        pts: row.pts,
        reb: row.reb,
        ast: row.ast,
        fg3m: row.fg3m,
        fga: row.fga,
      });
    }
  }
  const clubs = new Map(NBA_TEAMS.map((team) => [team.abbr, team.fullName]));
  return mockupCast(lines).map((club) => ({
    ...club,
    teamName: clubs.get(club.teamAbbr) ?? club.teamAbbr,
    headshotKey: faces.get(club.id) ?? null,
  }));
}

/**
 * Both clubs' rest from the saved schedule for the five mockup players,
 * before his soonest game that has not started, or his most recent saved
 * game when none is still ahead.
 */
export function loadMockupRest(): MockupRest[] {
  const games = loadRealGames();
  const teams = new Map(NBA_TEAMS.map((team) => [team.abbr, team]));
  return loadMockupCast().flatMap((player) => {
    const team = teams.get(player.teamAbbr);
    if (!team) return [];
    const game = clubGame(games, (row) => row.away.team.abbr === team.abbr || row.home.team.abbr === team.abbr);
    return [mockupRestFor(player.id, team, game, games)];
  });
}

/** Every saved game on the night of each player's game, the same game Health uses. */
export function loadMockupNights(): MockupNight[] {
  const games = loadRealGames();
  const teams = new Map(NBA_TEAMS.map((team) => [team.abbr, team]));
  return loadMockupCast().flatMap((player) => {
    const team = teams.get(player.teamAbbr);
    if (!team) return [];
    const game = clubGame(games, (row) => row.away.team.abbr === team.abbr || row.home.team.abbr === team.abbr);
    return [mockupNight(player.id, team, game, games)];
  });
}

/**
 * The saved moneyline for each of the five mockup players.
 * Among his games that have both prices: the soonest that has not started,
 * otherwise the most recent.
 */
export function loadMockupWin(): MockupWin[] {
  const games = loadRealGames();
  const teams = new Map(NBA_TEAMS.map((team) => [team.abbr, team]));
  return loadMockupCast().flatMap((player): MockupWin[] => {
    const team = teams.get(player.teamAbbr);
    if (!team) return [];
    const game = clubGame(games, (row) => (row.away.team.abbr === team.abbr || row.home.team.abbr === team.abbr) && hasMoneyline(row));
    if (!game?.markets) {
      return [{ playerId: player.id, away: null, home: null, side: null, gameDate: null }];
    }
    const awayPrice = postedPrice(game.markets.moneyline.away.price);
    const homePrice = postedPrice(game.markets.moneyline.home.price);
    if (awayPrice === null || homePrice === null) {
      return [{ playerId: player.id, away: null, home: null, side: null, gameDate: null }];
    }
    return [
      {
        playerId: player.id,
        away: { team: game.away.team, price: awayPrice },
        home: { team: game.home.team, price: homePrice },
        side: game.away.team.abbr === team.abbr ? "away" : "home",
        gameDate: game.date,
      },
    ];
  });
}

/**
 * Both clubs' last five finished games before the matchup Health uses:
 * the soonest game that has not started, or the most recent when none is ahead.
 */
export function loadMockupLastFive(): MockupLastFive[] {
  const games = loadRealGames();
  const nights = games.map(toScheduleNight);
  const teams = new Map(NBA_TEAMS.map((team) => [team.abbr, team]));
  const abbr: Record<string, string> = {};
  const logos: Record<string, string | null> = {};
  for (const team of NBA_TEAMS) {
    abbr[team.id] = team.abbr;
    logos[team.id] = team.logoKey;
  }
  return loadMockupCast().flatMap((player): MockupLastFive[] => {
    const team = teams.get(player.teamAbbr);
    if (!team) return [];
    const game = clubGame(games, (row) => row.away.team.abbr === team.abbr || row.home.team.abbr === team.abbr);
    if (!game) {
      return [{ playerId: player.id, away: null, home: null, side: null, gameDate: null }];
    }
    const before = { id: game.id, date: game.date, startsAt: game.startsAt };
    return [
      {
        playerId: player.id,
        away: lastFiveClub(game.away.team, clubNights(game.away.team.id, nights, []), before, abbr, logos),
        home: lastFiveClub(game.home.team, clubNights(game.home.team.id, nights, []), before, abbr, logos),
        side: game.away.team.abbr === team.abbr ? "away" : "home",
        gameDate: game.date,
      },
    ];
  });
}

/** Each club's conference from the saved standings file. */
export function loadStandingConferences(): Record<string, "East" | "West"> {
  const conferences: Record<string, "East" | "West"> = {};
  for (const row of savedStandings as SavedStanding[]) conferences[row.abbr] = row.conference;
  return conferences;
}

function standingClub(team: Team, saved: ReadonlyMap<string, SavedStanding>): MockupStandingClub {
  const row = saved.get(team.abbr);
  if (!row) {
    return { team, conference: null, conferenceRank: null, record: null, home: null, road: null };
  }
  return {
    team,
    conference: row.conference,
    conferenceRank: row.conferenceRank,
    record: standingRecord(row.wins, row.losses),
    home: row.home,
    road: row.road,
  };
}

/**
 * Both clubs' saved standings for the game Health uses:
 * the soonest game that has not started, or the most recent when none is ahead.
 * The conference tables are worked out from the saved finals before that game.
 */
export function loadMockupStandings(): MockupStandings[] {
  const games = loadRealGames();
  const teams = new Map(NBA_TEAMS.map((team) => [team.abbr, team]));
  const saved = new Map((savedStandings as SavedStanding[]).map((row) => [row.abbr, row]));
  const conferences = loadStandingConferences();
  return loadMockupCast().flatMap((player): MockupStandings[] => {
    const team = teams.get(player.teamAbbr);
    if (!team) return [];
    const game = clubGame(games, (row) => row.away.team.abbr === team.abbr || row.home.team.abbr === team.abbr);
    if (!game) {
      return [{ playerId: player.id, away: null, home: null, side: null, gameDate: null, tables: [] }];
    }
    return [
      {
        playerId: player.id,
        away: standingClub(game.away.team, saved),
        home: standingClub(game.home.team, saved),
        side: game.away.team.abbr === team.abbr ? "away" : "home",
        gameDate: game.date,
        tables: conferenceTables(game, games, conferences),
      },
    ];
  });
}

function lineKey(date: string, id: string): string {
  return `${date}|${id}`;
}

function quoteMap(lines: readonly SavedGameLine[]): Map<string, MockupLineQuote> {
  return new Map(lines.map((line) => [lineKey(line.date, line.id), line]));
}

/**
 * Both clubs' latest saved prices for the game Health uses, and the open-to-latest
 * path when both saves exist. Any other league is an empty list.
 */
export function loadMockupOdds(): MockupOdds[] {
  const games = loadRealGames();
  const teams = new Map(NBA_TEAMS.map((team) => [team.abbr, team]));
  const opens = quoteMap(bdlLines as SavedGameLine[]);
  const latests = quoteMap(savedLines as SavedGameLine[]);
  return loadMockupCast().flatMap((player): MockupOdds[] => {
    const team = teams.get(player.teamAbbr);
    if (!team) return [];
    const game = clubGame(games, (row) => row.away.team.abbr === team.abbr || row.home.team.abbr === team.abbr);
    if (!game) {
      return [{ playerId: player.id, away: null, home: null, side: null, gameDate: null, matchup: null, path: null, oneSave: false }];
    }
    const key = lineKey(game.date, game.id);
    return [mockupOddsFromQuotes(player.id, game.away, game.home, team.abbr, game.date, opens.get(key) ?? null, latests.get(key) ?? null)];
  });
}

function postedPrice(price: number | undefined): number | null {
  if (price === undefined || price === 0) return null;
  return price;
}

function hasMoneyline(game: Game): boolean {
  return postedPrice(game.markets?.moneyline.away.price) !== null && postedPrice(game.markets?.moneyline.home.price) !== null;
}

function injuryCards(team: Team, index: GoatIndex, season: SeasonYear): InjuryReportEntry[] {
  return (index.injuries.get(team.abbr) ?? []).map((entry) => injuryEntry(entry, team, index, season));
}
