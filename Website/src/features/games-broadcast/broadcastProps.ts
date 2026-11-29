import type { Game, GameMatchup, GameRoster, PlayerResearch, RotationPlayer } from "@/data/types";
import { formatTipTime } from "@/lib/format";
import { opponentPropRank, type PropLogGame } from "./propLog";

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
    underBook: PlayerResearch["props"][number]["under"]["book"];
  } | null;
  hits: { hits: number; total: number } | null;
  log: PropLogGame[];
  impactNote: string | null;
  oppRank: { rank: number; label: string } | null;
  zones: { zone: CourtZoneId; share: number; oppRank: number | null }[];
  opponentDefRank: number | null;
  opponentName: string | null;
  out: boolean;
}

export interface BroadcastPropGame {
  id: string;
  label: string;
  awayAbbr: string;
  homeAbbr: string;
  tip: string;
  players: BroadcastPropPlayer[];
}

/** Tonight's rotations, with each player's existing log and featured prop. */
export function broadcastPropBoard(
  games: readonly Game[],
  matchups: readonly (GameMatchup | null)[],
  research: ReadonlyMap<string, PlayerResearch>,
): BroadcastPropGame[] {
  return games.flatMap((game, index) => {
    const matchup = matchups[index];
    if (!matchup) return [];
    const awayDef = finiteRank(matchup.comparison.away.season.radar.def);
    const homeDef = finiteRank(matchup.comparison.home.season.radar.def);
    const players = [
      ...sidePlayers(matchup.rosters.away, matchup.rosters.home, homeDef, false, research),
      ...sidePlayers(matchup.rosters.home, matchup.rosters.away, awayDef, true, research),
    ];
    return [{
      id: game.id,
      label: `${game.away.team.abbr} @ ${game.home.team.abbr}`,
      awayAbbr: game.away.team.abbr,
      homeAbbr: game.home.team.abbr,
      tip: formatTipTime(game.startsAt),
      players,
    }];
  });
}

function sidePlayers(
  roster: GameRoster,
  opponent: GameRoster,
  opponentDefRank: number | null,
  isHome: boolean,
  research: ReadonlyMap<string, PlayerResearch>,
): BroadcastPropPlayer[] {
  const starters = roster.starters.flatMap((entry, index) =>
    entry ? [toPlayer(entry, opponent.starters[index]?.player.name ?? null, roster, opponent.team.abbr, isHome, opponentDefRank, research)] : [],
  );
  const bench = roster.bench.map((entry) => toPlayer(entry, null, roster, opponent.team.abbr, isHome, opponentDefRank, research));
  return [...starters, ...bench];
}

function toPlayer(
  entry: RotationPlayer,
  opponentName: string | null,
  roster: GameRoster,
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
          underPrice: featured.under.price,
          underBook: featured.under.book,
        }
      : null,
    hits: entry.featuredHits,
    log: (detail?.gameLog ?? []).map((item) => ({
      id: item.id,
      date: item.date,
      opp: item.opponentAbbr,
      isHome: item.isHome,
      pts: item.pts,
      reb: item.reb,
      ast: item.ast,
      threes: item.threes,
    })),
    impactNote: detail?.teammateOut?.impactNote ?? null,
    oppRank: featured && detail ? opponentPropRank(featured.stat, detail.upcoming.oppRanks) : null,
    zones: courtZones(season, opponentDefRank),
    opponentDefRank,
    opponentName,
    out: roster.injuries.some((injury) => injury.status === "OUT" && injury.playerName === entry.player.name),
  };
}

function finiteRank(rank: number): number | null {
  return Number.isFinite(rank) ? rank : null;
}

interface ZoneSplit {
  zone: string;
  share: number;
  oppRank: number;
}

/** The five court zones. Mid-range uses its stored row, or the remainder of the other four. */
export function courtZones(season: readonly ZoneSplit[], defRank: number | null): { zone: CourtZoneId; share: number; oppRank: number | null }[] {
  const read = (zone: CourtZoneId) => {
    const split = season.find((item) => item.zone === zone);
    if (!split || !Number.isFinite(split.share)) return null;
    return { zone, share: split.share, oppRank: Number.isFinite(split.oppRank) ? split.oppRank : null };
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
