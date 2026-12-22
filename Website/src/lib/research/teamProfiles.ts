import type { RadarAxis, RankedValue, TeamProfile, TeamStatKey, TeamWindowProfile } from "@/data/types";
import { DEFAULT_SEASON, type SeasonYear } from "@/lib/season";
import { COMPARISON_WINDOW_GAMES } from "./matchup";
import type { TeamBoxLine } from "./team/teamLog";

/** The columns this chart reads. The fixture files carry more; these are the ones that count. */
export interface ProfileAverage {
  season: number;
  team: string;
  category: string;
  type: string;
  stats: Record<string, number>;
}

export interface ProfileLog {
  season: number;
  date: string;
  team: string;
  away: string;
  home: string;
  min: number | null;
  pts: number;
  reb: number;
  ast: number;
  fgm: number | null;
  fga: number | null;
  fg3m: number | null;
  fg3a: number | null;
  tov: number | null;
}

export interface ProfilePace {
  season?: number;
  date: string;
  team: string;
  pace: number | null;
}

interface Side {
  pts: number;
  fgPct: number | null;
  fg3Pct: number | null;
  reb: number;
  ast: number;
  tov: number | null;
  pace: number | null;
  threes: number | null;
  off: number | null;
  def: number | null;
}

interface Pair {
  offense: Side;
  defense: Side;
}

/** Every club that has a window, with its figures over that window. Ranks are counted inside it. */
type League = readonly ({ team: string } & Pair)[];

/**
 * League profiles for the saved season. A team with no season line is left out.
 * A recent window ranks only the clubs with that many saved games this season,
 * and is null for a club with fewer. `prior` is last season's line and ranks.
 */
export function teamProfiles(
  averages: readonly ProfileAverage[],
  logs: readonly ProfileLog[],
  advanced: readonly ProfilePace[],
  seasonYear: SeasonYear = DEFAULT_SEASON,
): Map<string, TeamProfile> {
  const season = seasonPairs(averages, seasonYear);
  const recent = recentSides(logs, advanced, seasonYear);
  const leagueOf = (pairs: Map<string, Pair>): League => [...pairs].map(([team, pair]) => ({ team, ...pair }));
  const recentLeague = (games: number): League =>
    [...season.keys()].flatMap((team) => {
      const played = recent.get(team) ?? [];
      return played.length < games ? [] : [{ team, ...averagePair(played.slice(-games)) }];
    });
  const leagues = {
    l3: recentLeague(COMPARISON_WINDOW_GAMES.l3),
    l5: recentLeague(COMPARISON_WINDOW_GAMES.l5),
    l10: recentLeague(COMPARISON_WINDOW_GAMES.l10),
    l20: recentLeague(COMPARISON_WINDOW_GAMES.l20),
    season: leagueOf(season),
    prior: leagueOf(seasonPairs(averages, seasonYear - 1)),
  };
  const profiles = new Map<string, TeamProfile>();
  for (const team of season.keys()) {
    profiles.set(team, {
      l3: ranked(team, leagues.l3),
      l5: ranked(team, leagues.l5),
      l10: ranked(team, leagues.l10),
      l20: ranked(team, leagues.l20),
      season: ranked(team, leagues.season)!,
      prior: ranked(team, leagues.prior),
    });
  }
  return profiles;
}

/** Each club's season line, offense and defense. A club missing either is left out. */
function seasonPairs(averages: readonly ProfileAverage[], seasonYear: number): Map<string, Pair> {
  const pairs = new Map<string, Pair>();
  for (const team of new Set(averages.filter((row) => row.season === seasonYear).map((row) => row.team))) {
    const offense = side(row(averages, team, "general", "base", seasonYear), row(averages, team, "general", "advanced", seasonYear), true);
    const defense = side(row(averages, team, "general", "opponent", seasonYear), row(averages, team, "general", "advanced", seasonYear), false);
    if (offense && defense) pairs.set(team, { offense, defense });
  }
  return pairs;
}

function row(averages: readonly ProfileAverage[], team: string, category: string, type: string, seasonYear: number): Record<string, number> | null {
  return averages.find((entry) => entry.season === seasonYear && entry.team === team && entry.category === category && entry.type === type)?.stats ?? null;
}

function percent(value: number | undefined): number | null {
  if (value === undefined || !Number.isFinite(value)) return null;
  return Math.round((value <= 1 ? value * 100 : value) * 10) / 10;
}

function side(base: Record<string, number> | null, advanced: Record<string, number> | null, offense: boolean): Side | null {
  if (!base || advanced?.pace === undefined) return null;
  const read = (key: string) => (offense ? base[key] : (base[`opp_${key}`] ?? base[key]));
  const pts = read("pts");
  const reb = read("reb");
  const ast = read("ast");
  const fgPct = read("fg_pct");
  const tov = read("tov");
  if (pts === undefined || reb === undefined || ast === undefined || fgPct === undefined || tov === undefined) return null;
  const rating = offense ? advanced.off_rating : advanced.def_rating;
  return {
    pts,
    fgPct: percent(fgPct),
    fg3Pct: percent(read("fg3_pct")),
    reb,
    ast,
    tov,
    pace: advanced.pace,
    threes: read("fg3m") ?? null,
    off: offense ? (rating ?? pts) : null,
    def: offense ? null : (rating ?? pts),
  };
}

interface GameSide {
  date: string;
  offense: Side;
  defense: Side;
}

function recentSides(logs: readonly ProfileLog[], advanced: readonly ProfilePace[], seasonYear: SeasonYear): Map<string, GameSide[]> {
  const games = new Map<string, { date: string; away: string; home: string; sides: Map<string, ProfileLog[]> }>();
  for (const row of logs) {
    if (row.season !== seasonYear || row.min === null || row.min <= 0) continue;
    const key = `${row.date}|${row.away}|${row.home}`;
    const game = games.get(key) ?? { date: row.date, away: row.away, home: row.home, sides: new Map() };
    const list = game.sides.get(row.team) ?? [];
    list.push(row);
    game.sides.set(row.team, list);
    games.set(key, game);
  }
  const paceOf = new Map<string, number[]>();
  for (const row of advanced) {
    if ((row.season !== undefined && row.season !== seasonYear) || row.pace === null || row.pace < 80 || row.pace > 130) continue;
    const key = `${row.date}|${row.team}`;
    const list = paceOf.get(key) ?? [];
    list.push(row.pace);
    paceOf.set(key, list);
  }
  const byTeam = new Map<string, GameSide[]>();
  for (const game of [...games.values()].sort((a, b) => a.date.localeCompare(b.date))) {
    for (const team of [game.away, game.home]) {
      const own = sum(game.sides.get(team) ?? []);
      const otherTeam = team === game.away ? game.home : game.away;
      const other = sum(game.sides.get(otherTeam) ?? []);
      if (!own || !other) continue;
      const pace = median(paceOf.get(`${game.date}|${team}`) ?? []);
      const list = byTeam.get(team) ?? [];
      list.push({
        date: game.date,
        offense: { ...own, pace, off: own.pts, def: null, threes: own.threes },
        defense: { ...other, pace, off: null, def: other.pts, threes: other.threes },
      });
      byTeam.set(team, list);
    }
  }
  return byTeam;
}

function sum(rows: readonly ProfileLog[]): Omit<Side, "pace" | "off" | "def"> | null {
  if (rows.length === 0 || rows.some((row) => row.tov === null || row.fgm === null || row.fga === null || row.fg3m === null || row.fg3a === null)) return null;
  const total = (key: "pts" | "reb" | "ast" | "tov" | "fgm" | "fga" | "fg3m" | "fg3a") => rows.reduce((sum, row) => sum + (row[key] ?? 0), 0);
  const fga = total("fga");
  const fg3a = total("fg3a");
  return {
    pts: total("pts"),
    reb: total("reb"),
    ast: total("ast"),
    tov: total("tov"),
    fgPct: fga > 0 ? Math.round((total("fgm") / fga) * 1000) / 10 : null,
    fg3Pct: fg3a > 0 ? Math.round((total("fg3m") / fg3a) * 1000) / 10 : null,
    threes: total("fg3m"),
  };
}

function median(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? null;
}

function averagePair(games: readonly GameSide[]): Pair {
  return { offense: averageSide(games.map((game) => game.offense)), defense: averageSide(games.map((game) => game.defense)) };
}

function averageSide(sides: readonly Side[]): Side {
  const mean = (values: readonly (number | null)[]) => {
    const kept = values.filter((value): value is number => value !== null);
    if (kept.length === 0) return null;
    return Math.round((kept.reduce((sum, value) => sum + value, 0) / kept.length) * 10) / 10;
  };
  return {
    pts: mean(sides.map((side) => side.pts)) ?? 0,
    fgPct: mean(sides.map((side) => side.fgPct)),
    fg3Pct: mean(sides.map((side) => side.fg3Pct)),
    reb: mean(sides.map((side) => side.reb)) ?? 0,
    ast: mean(sides.map((side) => side.ast)) ?? 0,
    tov: mean(sides.map((side) => side.tov)),
    pace: mean(sides.map((side) => side.pace)),
    threes: mean(sides.map((side) => side.threes)),
    off: mean(sides.map((side) => side.off)),
    def: mean(sides.map((side) => side.def)),
  };
}

/** The club's figures and ranks inside one window's league. Null when the club is not in it. */
function ranked(team: string, league: League): TeamWindowProfile | null {
  const mine = league.find((entry) => entry.team === team);
  if (!mine) return null;
  return {
    radar: {
      off: rank(league.map((entry) => ({ team: entry.team, value: entry.offense.off ?? entry.offense.pts })), team, true),
      def: rank(league.map((entry) => ({ team: entry.team, value: entry.defense.def ?? entry.defense.pts })), team, false),
      pace: rank(league.map((entry) => ({ team: entry.team, value: entry.offense.pace })), team, true),
      threes: rank(league.map((entry) => ({ team: entry.team, value: entry.offense.threes })), team, true),
      reb: rank(league.map((entry) => ({ team: entry.team, value: entry.offense.reb })), team, true),
      tov: rank(league.map((entry) => ({ team: entry.team, value: entry.offense.tov })), team, false),
    },
    offense: statsOf(mine.offense, league.map((entry) => entry.offense), true),
    defense: statsOf(mine.defense, league.map((entry) => entry.defense), false),
  };
}

function statsOf(side: Side, league: readonly Side[], higherIsBetter: boolean): Record<TeamStatKey, RankedValue> {
  const value = (key: TeamStatKey, row: Side): number | null => (key === "pace" ? row.pace : key === "tov" ? row.tov : key === "fgPct" ? row.fgPct : key === "fg3Pct" ? row.fg3Pct : row[key]);
  const better = (key: TeamStatKey) => (key === "tov" ? !higherIsBetter : higherIsBetter);
  const keys: TeamStatKey[] = ["pts", "fgPct", "fg3Pct", "reb", "ast", "tov", "pace"];
  return Object.fromEntries(
    keys.map((key) => {
      const mine = value(key, side);
      const betterCount = league.filter((row) => {
        const other = value(key, row);
        return other !== null && mine !== null && (better(key) ? other > mine : other < mine);
      }).length;
      return [key, { value: mine ?? 0, rank: mine === null ? league.length : betterCount + 1 }];
    }),
  ) as Record<TeamStatKey, RankedValue>;
}

function rank(rows: readonly { team: string; value: number | null }[], team: string, higherIsBetter: boolean): number {
  const mine = rows.find((row) => row.team === team)?.value;
  if (mine === null || mine === undefined) return rows.length;
  const better = rows.filter((row) => row.value !== null && (higherIsBetter ? row.value! > mine : row.value! < mine)).length;
  return better + 1;
}

export type { RadarAxis };

/**
 * Points, rebounds and assists for each club in each game. A night with no
 * played rows is left out. Shooting fields are not required, so a box that
 * the rank builder skips still counts here.
 */
export function teamBoxLines(logs: readonly ProfileLog[], seasonYear: SeasonYear): TeamBoxLine[] {
  const games = new Map<string, { date: string; away: string; home: string; sides: Map<string, { pts: number; reb: number; ast: number }> }>();
  for (const row of logs) {
    if (row.season !== seasonYear || row.min === null || row.min <= 0) continue;
    const key = `${row.date}|${row.away}|${row.home}`;
    const game = games.get(key) ?? { date: row.date, away: row.away, home: row.home, sides: new Map() };
    const side = game.sides.get(row.team) ?? { pts: 0, reb: 0, ast: 0 };
    side.pts += row.pts;
    side.reb += row.reb;
    side.ast += row.ast;
    game.sides.set(row.team, side);
    games.set(key, game);
  }
  const lines: TeamBoxLine[] = [];
  for (const game of games.values()) {
    for (const team of [game.away, game.home]) {
      const side = game.sides.get(team);
      if (!side) continue;
      const opponent = team === game.away ? game.home : game.away;
      lines.push({ date: game.date, teamId: team.toLowerCase(), opponentId: opponent.toLowerCase(), pts: side.pts, reb: side.reb, ast: side.ast });
    }
  }
  return lines;
}
