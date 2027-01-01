/**
 * How each club defends each kind of play, from NBA.com's public stats page.
 * BallDontLie has only the offensive side. The feed is unofficial, so an answer
 * that is not exactly what was asked for is refused and the last save stays.
 */
import { PLAY_TYPE_KEYS, type PlayTypeDefense, type PlayTypeKey } from "../../../lib/research/playTypeRanks";
import { NBA_TEAMS } from "./teams";

export interface SavedPlayType extends PlayTypeDefense {
  /** The Eastern day it was read, "2027-01-01". */
  asOf: string;
}

const NBA_NAMES: Record<PlayTypeKey, string> = {
  pnrHandler: "PRBallHandler",
  iso: "Isolation",
  transition: "Transition",
  spotUp: "Spotup",
  handoff: "Handoff",
  postUp: "Postup",
  putback: "OffRebound",
  offScreen: "OffScreen",
};

/** The page answers only a request that looks like its own. */
export const NBA_STATS_HEADERS = {
  "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36",
  Referer: "https://www.nba.com/",
  Origin: "https://www.nba.com",
};

/** 2026 is "2026-27". */
function seasonText(season: number): string {
  return `${season}-${String((season + 1) % 100).padStart(2, "0")}`;
}

export function playTypeUrl(season: number, playType: PlayTypeKey): string {
  const url = new URL("https://stats.nba.com/stats/synergyplaytypes");
  const params = { LeagueID: "00", PerMode: "Totals", PlayType: NBA_NAMES[playType], PlayerOrTeam: "T", SeasonType: "Regular Season", SeasonYear: seasonText(season), TypeGrouping: "defensive" };
  for (const [name, value] of Object.entries(params)) url.searchParams.set(name, value);
  return url.toString();
}

const TEAM_BY_NBA_ID = new Map(NBA_TEAMS.map((team) => [Number(team.logoKey), team.abbr]));
/** Points a possession is printed to three places. */
const PPP_SLACK = 0.0011;

/** The 30 clubs in one answer. Throws with the reason when any part of it is not what was asked for. */
export function parsePlayTypes(body: unknown, season: number, playType: PlayTypeKey, asOf: string): SavedPlayType[] {
  const set = (body as { resultSets?: { headers?: unknown; rowSet?: unknown }[] } | null)?.resultSets?.[0];
  if (!set || !Array.isArray(set.headers) || !Array.isArray(set.rowSet)) throw new Error("no table in the answer");
  const headers = set.headers as string[];
  const column = (name: string) => {
    const index = headers.indexOf(name);
    if (index < 0) throw new Error(`no ${name} column`);
    return index;
  };
  const at = { season: column("SEASON_ID"), team: column("TEAM_ID"), side: column("TYPE_GROUPING"), ppp: column("PPP"), poss: column("POSS"), points: column("PTS") };
  const rows = (set.rowSet as unknown[][]).map((row): SavedPlayType => {
    const team = TEAM_BY_NBA_ID.get(Number(row[at.team]));
    if (!team) throw new Error(`unknown club ${String(row[at.team])}`);
    if (String(row[at.season]) !== `2${season}`) throw new Error(`${team} is from season ${String(row[at.season])}`);
    if (String(row[at.side]).toLowerCase() !== "defensive") throw new Error(`${team} is not the defensive side`);
    const poss = row[at.poss];
    const points = row[at.points];
    const ppp = row[at.ppp];
    if (typeof poss !== "number" || typeof points !== "number" || typeof ppp !== "number" || poss <= 0 || points < 0) throw new Error(`${team} has no possessions`);
    if (Math.abs(points / poss - ppp) > PPP_SLACK) throw new Error(`${team} points and possessions do not give ${ppp}`);
    return { season, team, playType, poss, points, asOf };
  });
  if (rows.length !== NBA_TEAMS.length || new Set(rows.map((row) => row.team)).size !== NBA_TEAMS.length) throw new Error(`${rows.length} clubs, not ${NBA_TEAMS.length}`);
  return rows.sort((a, b) => a.team.localeCompare(b.team));
}

/** The saved rows with one season and type replaced. */
export function mergePlayTypes(saved: readonly SavedPlayType[], fresh: readonly SavedPlayType[]): SavedPlayType[] {
  const answered = new Set(fresh.map((row) => `${row.season}|${row.playType}`));
  return [...saved.filter((row) => !answered.has(`${row.season}|${row.playType}`)), ...fresh].sort(
    (a, b) => a.season - b.season || PLAY_TYPE_KEYS.indexOf(a.playType) - PLAY_TYPE_KEYS.indexOf(b.playType) || a.team.localeCompare(b.team),
  );
}

/** What is still to read: a finished season once, and the current one again each day. */
export function duePlayTypes(saved: readonly SavedPlayType[], seasons: readonly number[], current: number, today: string): { season: number; playType: PlayTypeKey }[] {
  const readOn = new Map(saved.map((row) => [`${row.season}|${row.playType}`, row.asOf]));
  return [...seasons]
    .sort((a, b) => b - a)
    .flatMap((season) => PLAY_TYPE_KEYS.map((playType) => ({ season, playType })))
    .filter(({ season, playType }) => {
      const asOf = readOn.get(`${season}|${playType}`);
      return asOf === undefined || (season === current && asOf < today);
    });
}
