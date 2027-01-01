import { boxStats } from "@/lib/research/stats";
import type { BookId, Game, NightMatchup, GameRoster, PlayerProp, PlayerResearch, BoardPlayer, StatId } from "@/data/types";
import { formatTipTime } from "@/lib/format";
import { gameMarks, isOut, type InjuryMark } from "@/lib/research/injuryMark";
import { defaultBroadcastPlayer, opponentPropRank, type PropLogGame } from "./propLog";
import { comparedPlayer } from "./propQueue";

export type CourtZoneId = "paint" | "lc3" | "rc3" | "atb3" | "mid";

const STORED_ZONES = ["paint", "lc3", "rc3", "atb3"] as const satisfies readonly CourtZoneId[];

export interface BroadcastPropPlayer {
  id: string;
  name: string;
  position: string;
  headshotKey: string | null;
  teamAbbr: string;
  opponentAbbr: string;
  isHome: boolean;
  prop: {
    stat: PlayerResearch["props"][number]["stat"];
    line: number;
    grade: PlayerResearch["props"][number]["grade"];
    overPrice: number;
    overBook: PlayerResearch["props"][number]["over"]["book"];
    underPrice: number;
    underBook: BookId;
  } | null;
  hits: { hits: number; total: number } | null;
  log: PropLogGame[];
  impactNote: string | null;
  oppRank: { rank: number; label: string } | null;
  zones: { zone: CourtZoneId; share: number; oppRank: number | null }[];
  opponentDefRank: number | null;
  opponentName: string | null;
  /** His mark from the injury report, before tip. */
  injury?: InjuryMark;
}

export interface BroadcastPropGame {
  id: string;
  label: string;
  awayAbbr: string;
  homeAbbr: string;
  tip: string;
  /** Confirmed once the lineup is locked. Expected until then. */
  lineup: "confirmed" | "projected";
  players: BroadcastPropPlayer[];
}

/** Tonight's rotations, with each player's existing log and featured prop. */
export function broadcastPropBoard(
  games: readonly Game[],
  matchups: readonly (NightMatchup | null)[],
  research: ReadonlyMap<string, PlayerResearch>,
): BroadcastPropGame[] {
  return games.flatMap((game, index) => {
    const matchup = matchups[index];
    if (!matchup) return [];
    const awayDef = matchup.comparison ? finiteRank(matchup.comparison.away.season.radar.def) : null;
    const homeDef = matchup.comparison ? finiteRank(matchup.comparison.home.season.radar.def) : null;
    const marks = gameMarks(game, matchup.rosters);
    const players = [
      ...sidePlayers(matchup.rosters.away, matchup.rosters.home, homeDef, false, research, marks),
      ...sidePlayers(matchup.rosters.home, matchup.rosters.away, awayDef, true, research, marks),
    ];
    return [{
      id: game.id,
      label: `${game.away.team.abbr} @ ${game.home.team.abbr}`,
      awayAbbr: game.away.team.abbr,
      homeAbbr: game.home.team.abbr,
      tip: formatTipTime(game.startsAt),
      lineup: matchup.rosters.lineupStatus,
      players,
    }];
  });
}

/** The URL values that decide who the props page shows. */
export interface BroadcastPlayerQuery {
  player?: string | null;
  game?: string | null;
}

export interface BroadcastPlayerPick {
  /** The player the page opens on when the URL names none: the named game's opener, else the night's. */
  fallback: string | null;
  /** The player the URL names when he is on the board, else the opener. A missing name is the board, so the screen does not treat this as chosen. */
  playerId: string | null;
  /** The player lined up across from him, or no one. */
  partnerId: string | null;
}

function opener(players: readonly BroadcastPropPlayer[]): string | null {
  const able = players.filter((player) => !isOut(player.injury));
  return defaultBroadcastPlayer((able.length > 0 ? able : players).map((player) => ({ id: player.id, grade: player.prop?.grade ?? null })));
}

/** The game's best featured grade, or its first player, passing over anyone ruled out. */
export function gameOpener(game: BroadcastPropGame): string | null {
  return opener(game.players);
}

/** Who the props page shows, worked out from the board alone. The page and its Stand Outs read the URL with this. */
export function pickBroadcastPlayer(board: readonly BroadcastPropGame[], query: BroadcastPlayerQuery): BroadcastPlayerPick {
  const players = board.flatMap((game) => game.players);
  const namedGame = query.game ? board.find((game) => game.id === query.game) : undefined;
  const fallback = (namedGame ? gameOpener(namedGame) : null) ?? opener(players);
  const playerId = query.player && players.some((player) => player.id === query.player) ? query.player : fallback;
  const selected = players.find((player) => player.id === playerId) ?? null;
  return { fallback, playerId, partnerId: comparedPlayer(selected, board)?.id ?? null };
}

/** `pickBroadcastPlayer` for a route: the board is built from the rotations, without anyone's research. */
export function resolveBroadcastPlayer(
  query: Record<string, string | string[] | undefined>,
  games: readonly Game[],
  matchups: readonly (NightMatchup | null)[],
): BroadcastPlayerPick {
  const read = (key: string) => (typeof query[key] === "string" ? (query[key] as string) : null);
  return pickBroadcastPlayer(broadcastPropBoard(games, matchups, new Map()), { player: read("player"), game: read("game") });
}

/** The stat of the player's featured prop in tonight's rotations. Null when he has none. */
export function featuredStat(matchups: readonly (NightMatchup | null)[], playerId: string | null): StatId | null {
  for (const matchup of matchups) {
    if (!matchup) continue;
    for (const roster of [matchup.rosters.away, matchup.rosters.home]) {
      const entry = [...roster.starters, ...roster.bench].find((item) => item?.player.id === playerId);
      if (entry) return entry.featuredProp?.stat ?? null;
    }
  }
  return null;
}

/**
 * The market to chart: the one asked for when it is posted, else the featured
 * prop when it is posted, else the best of the ordered list.
 */
export function broadcastMarket(ordered: readonly PlayerProp[], featuredStat: StatId | null, stat: StatId | null): PlayerProp | null {
  return ordered.find((prop) => prop.stat === stat) ?? ordered.find((prop) => prop.stat === featuredStat) ?? ordered[0] ?? null;
}

function sidePlayers(
  roster: GameRoster<BoardPlayer>,
  opponent: GameRoster<BoardPlayer>,
  opponentDefRank: number | null,
  isHome: boolean,
  research: ReadonlyMap<string, PlayerResearch>,
  marks: ReadonlyMap<string, InjuryMark>,
): BroadcastPropPlayer[] {
  const starters = roster.starters.flatMap((entry, index) =>
    entry ? [toPlayer(entry, opponent.starters[index]?.player.name ?? null, roster, opponent.team.abbr, isHome, opponentDefRank, research)] : [],
  );
  const bench = roster.bench.map((entry) => toPlayer(entry, null, roster, opponent.team.abbr, isHome, opponentDefRank, research));
  return [...starters, ...bench].map((player) => {
    const injury = marks.get(player.id);
    return injury ? { ...player, injury } : player;
  });
}

function toPlayer(
  entry: BoardPlayer,
  opponentName: string | null,
  roster: GameRoster<BoardPlayer>,
  opponentAbbr: string,
  isHome: boolean,
  opponentDefRank: number | null,
  research: ReadonlyMap<string, PlayerResearch>,
): BroadcastPropPlayer {
  const detail = research.get(entry.player.id);
  const featured = entry.featuredProp;
  const season = detail?.shotProfile.zones.season ?? [];
  return {
    id: entry.player.id,
    name: entry.player.name,
    position: entry.player.position,
    headshotKey: entry.player.headshotKey,
    teamAbbr: roster.team.abbr,
    opponentAbbr,
    isHome,
    prop: featured
      ? {
          stat: featured.stat,
          line: featured.line,
          grade: featured.grade,
          overPrice: featured.over.price,
          overBook: featured.over.book,
          underPrice: featured.under?.price ?? 0,
          underBook: featured.under?.book ?? featured.over.book,
        }
      : null,
    hits: entry.featuredHits,
    log: (detail?.gameLog ?? []).map((item) => ({
      id: item.id,
      date: item.date,
      opp: item.opponentAbbr,
      isHome: item.isHome,
      ...boxStats(item),
    })),
    impactNote: detail?.teammateOut?.impactNote ?? null,
    oppRank: featured && detail ? opponentPropRank(featured.stat, detail.upcoming.oppRanks, detail.upcoming.def) : null,
    zones: courtZones(season, opponentDefRank),
    opponentDefRank,
    opponentName,
  };
}

function finiteRank(rank: number): number | null {
  return Number.isFinite(rank) ? rank : null;
}

interface ZoneSplit {
  zone: string;
  share: number;
  oppRank: number | null;
}

/** The five court zones. Mid-range uses its stored row, or the remainder of the other four. */
export function courtZones(season: readonly ZoneSplit[], defRank: number | null): { zone: CourtZoneId; share: number; oppRank: number | null }[] {
  const read = (zone: CourtZoneId) => {
    const split = season.find((item) => item.zone === zone);
    if (!split || !Number.isFinite(split.share)) return null;
    return { zone, share: split.share, oppRank: typeof split.oppRank === "number" && Number.isFinite(split.oppRank) ? split.oppRank : null };
  };
  const zones = STORED_ZONES.flatMap((zone) => {
    const row = read(zone);
    return row ? [row] : [];
  });
  const storedMid = read("mid");
  if (storedMid) return [...zones, storedMid];
  const four = STORED_ZONES.map((zone) => read(zone));
  if (four.some((row) => row === null)) return zones;
  const share = Math.max(0, 100 - four.reduce((sum, row) => sum + (row?.share ?? 0), 0));
  if (share === 0) return zones;
  return [...zones, { zone: "mid", share, oppRank: defRank }];
}
