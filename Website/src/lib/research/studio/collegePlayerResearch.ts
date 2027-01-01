import type {
  BoardPlayer,
  Game,
  GameRosters,
  OppRanks,
  Player,
  PlayerGameLogEntry,
  PlayerProp,
  PlayerResearch,
  Position,
  StatId,
  Team,
} from "@/data/types";
import type { CollegeProp } from "@/data/types";
import { computeHitRate } from "@/lib/research/hitRate";
import { defenseGroup } from "@/lib/research/oppRanks";
import { STAT_FAMILIES, getStatValue, type StatPart } from "@/lib/research/stats";
import { collegeEspnPlayerId, collegeStudioPlayerId, type CollegePlayerLogGame, type CollegeRosterPlayer } from "./collegePlayers";

const EMPTY_RANKS: OppRanks = {
  dvp: null,
  pnr: null,
  defRtg: null,
  pace: null,
  iso: null,
  transition: null,
  ftRate: null,
  rebAllowed: null,
  zoneAtb3: null,
  zoneRim: null,
  paintPts: null,
  pullUp: null,
  catchShoot: null,
  corner3: null,
};

const FEATURED: readonly StatId[] = ["PTS", "REB", "AST", "3PM", "PRA", "PA", "PR", "RA"];

function listedPosition(position: string): Position {
  const key = position.trim().toUpperCase();
  if (key === "PG" || key === "SG" || key === "SF" || key === "PF" || key === "C" || key === "G" || key === "F") return key;
  if (key.startsWith("G")) return "G";
  if (key.startsWith("C")) return "C";
  return "F";
}

function matchupPosition(position: string): Player["matchupPosition"] {
  const listed = listedPosition(position);
  if (listed === "PG" || listed === "SG" || listed === "SF" || listed === "PF" || listed === "C") return listed;
  if (listed === "G") return "PG";
  return "SF";
}

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/** Values a college log can answer for one stat. A blank figure leaves that game out. */
export function collegeStatValues(log: readonly CollegePlayerLogGame[], stat: StatId): number[] {
  const parts = STAT_FAMILIES[stat].components;
  return log.flatMap((game) => {
    const box: Partial<Record<StatPart, number | null>> = {
      pts: game.pts,
      reb: game.reb,
      ast: game.ast,
      threes: game.fg3m,
    };
    if (parts.some((part) => box[part] == null)) return [];
    const value = getStatValue({ pts: box.pts!, reb: box.reb!, ast: box.ast!, threes: box.threes! }, stat);
    return value === null ? [] : [value];
  });
}

/** Chart rows for a college log. A game missing a counting figure stays out, never as zero. */
export function collegeChartLog(log: readonly CollegePlayerLogGame[]): PlayerGameLogEntry[] {
  const rows: PlayerGameLogEntry[] = [];
  for (const [index, game] of log.entries()) {
    if (game.min === null || game.pts === null || game.reb === null || game.ast === null || game.fg3m === null) continue;
    const previous = log[index - 1];
    rows.push({
      id: game.id,
      date: game.date,
      opponentAbbr: game.opponentAbbr,
      opponentLogoKey: game.opponentLogoKey ?? null,
      isHome: game.isHome,
      restDays: previous ? Math.max(0, daysBetween(previous.date, game.date) - 1) : 1,
      min: game.min,
      pts: game.pts,
      reb: game.reb,
      ast: game.ast,
      threes: game.fg3m,
      fgm: game.fgm ?? 0,
      fga: game.fga ?? 0,
      fg3m: game.fg3m,
      fg3a: 0,
      ftm: 0,
      fta: null,
      pf: null,
      usg: null,
      oppRanks: EMPTY_RANKS,
      teammatesOut: [],
    });
  }
  return rows;
}

function collegePlayer(player: CollegeRosterPlayer, team: Team): Player {
  const position = listedPosition(player.position);
  return {
    id: player.id,
    leagueId: "cbb",
    teamId: team.id,
    name: player.name,
    position,
    matchupPosition: matchupPosition(player.position),
    positionGroup: defenseGroup(player.position),
    role: "starter",
    depthOrder: 0,
    headshotKey: null,
  };
}

function boardPlayer(player: CollegeRosterPlayer, team: Team, featured: PlayerProp | null): BoardPlayer {
  return {
    player: collegePlayer(player, team),
    featuredProp: featured,
    featuredHits: null,
  };
}

function emptyRoster(team: Team, players: readonly CollegeRosterPlayer[], props: readonly PlayerProp[]): GameRosters<BoardPlayer>["away"] {
  return {
    team,
    starters: players.map((player) => boardPlayer(player, team, props.find((prop) => prop.playerId === player.id && prop.isFeatured) ?? null)),
    bench: [],
    injuries: [],
  };
}

/** Posted college props for one player, as the chart reads them. Grade stays null. */
export function collegePlayerProps(playerId: string, game: Game, saved: readonly CollegeProp[], vendorGameId?: string): PlayerProp[] {
  const espn = collegeEspnPlayerId(playerId);
  const mine = saved.filter((row) => row.playerId === espn && row.date === game.date && (vendorGameId === undefined || row.gameId === vendorGameId));
  const featured = FEATURED.find((stat) => mine.some((row) => row.stat === stat)) ?? mine[0]?.stat ?? null;
  return mine.map((row) => ({
    playerId,
    gameId: game.id,
    stat: row.stat,
    line: row.line,
    over: { price: row.over, book: row.book },
    under: { price: row.under, book: row.book },
    grade: null,
    isFeatured: row.stat === featured,
  }));
}

export interface CollegeResearchInput {
  player: CollegeRosterPlayer;
  team: Team;
  opponent: Team;
  game: Game;
  log: readonly CollegePlayerLogGame[];
  props: readonly CollegeProp[];
  roster: { away: readonly CollegeRosterPlayer[]; home: readonly CollegeRosterPlayer[] };
  vendorGameId?: string;
}

/** NBA chart research from a college box log and that night's posted props. */
export function collegePlayerResearch(input: CollegeResearchInput): PlayerResearch | null {
  const props = collegePlayerProps(input.player.id, input.game, input.props, input.vendorGameId);
  if (props.length === 0) return null;
  const isHome = input.team.id === input.game.home.team.id;
  const gameLog = collegeChartLog(input.log.filter((game) => game.date <= input.game.date));
  const previous = [...gameLog].reverse().find((entry) => entry.date < input.game.date);
  return {
    player: collegePlayer(input.player, input.team),
    team: input.team,
    opponent: input.opponent,
    game: input.game,
    isHome,
    props,
    gameLog,
    priorLog: [],
    olderLog: [],
    missedLog: [],
    upcoming: {
      gameId: input.game.id,
      date: input.game.date,
      opponentAbbr: input.opponent.abbr,
      isHome,
      restDays: previous ? Math.max(0, daysBetween(previous.date, input.game.date) - 1) : 1,
      projectedMin: null,
      projectedFga: null,
      oppRanks: EMPTY_RANKS,
      teammatesOut: [],
    },
    shotProfile: { zones: { l5: [], season: [] }, shotTypes: { l5: [], season: [] }, playTypes: { l5: [], season: [] } },
    similar: [],
    teammateOut: null,
    rosters: {
      gameId: input.game.id,
      lineupStatus: "projected",
      away: emptyRoster(input.game.away.team, input.roster.away, props),
      home: emptyRoster(input.game.home.team, input.roster.home, props),
    },
  };
}

/** Season hit rate for one posted line. A blank figure is left out. Null when nothing qualifies. */
export function collegeHitRate(log: readonly CollegePlayerLogGame[], stat: StatId, line: number) {
  return computeHitRate(collegeStatValues(log, stat), line);
}

export { collegeStudioPlayerId };
