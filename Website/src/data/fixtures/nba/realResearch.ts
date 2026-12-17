import type {
  Game,
  GameMatchup,
  InjuryReportEntry,
  LeaderRow,
  MatchupSample,
  MissedGame,
  OppRanks,
  Player,
  PlayerGameLogEntry,
  PlayerProp,
  PlayerResearch,
  Position,
  PositionGroup,
  RotationPlayer,
  SampleLine,
  ShotZoneSplit,
  StatAverages,
  StatId,
  Team,
  TeamProfile,
} from "../../types";
import { absenceMinutes } from "@/lib/research/availability";
import { defenseGroup, enteringRanks, type DefenseGroup, type GroupPointsNight } from "@/lib/research/oppRanks";
import { DEFAULT_SEASON, PRIOR_SEASON, seasonOfDate, type SeasonYear } from "@/lib/season";
import { computeHitRate } from "@/lib/research/hitRate";
import { MATCHUP_SAMPLES } from "@/lib/research/matchupSamples";
import { STAT_FAMILIES, getStatValue } from "@/lib/research/stats";
import { teamProfiles } from "@/lib/research/teamProfiles";
import type { SavedAdvanced, SavedProp, SavedShotZone, SavedTeamAverage, ShotZone } from "./realGoatFeeds";
import type { SavedPlayerGame } from "./realGoat";
import { played } from "./realGoat";
import { headshotFor } from "./headshots";
import { buildRealMatchupSource, type GoatIndex } from "./realMatchup";

const FEATURED: readonly StatId[] = ["PTS", "REB", "AST", "3PM", "PRA", "PA", "PR", "RA", "DD"];
const ZONES: readonly ShotZone[] = ["paint", "lc3", "rc3", "atb3", "mid"];
const MIN_SAMPLE = 8;
const MIN_MINUTES = 20;
const MIN_LINE = 1.5;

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

export interface RealResearchInput {
  index: GoatIndex;
  logs: readonly SavedPlayerGame[];
  props: readonly SavedProp[];
  zones: readonly SavedShotZone[];
  averages: readonly SavedTeamAverage[];
  advanced: readonly SavedAdvanced[];
}

/** The roster, props, log, and shot zones for one saved player in one saved game. */
export function buildRealResearch(game: Game, playerId: string, input: RealResearchInput): PlayerResearch | null {
  const source = buildRealMatchupSource(game, input.index);
  const vendorId = vendorOf(input.index, playerId);
  if (vendorId === null) return null;
  const side = [...source.rosters.away.starters, ...source.rosters.away.bench, ...source.rosters.home.starters, ...source.rosters.home.bench].find(
    (entry) => entry.player.id === playerId,
  );
  const prior = side ? null : lastAppearance(input.index.logs.get(vendorId) ?? [], game);
  if (!side && !prior) return null;
  const home = side ? side.player.teamId === game.home.team.id : prior!.team === game.home.team.abbr;
  const team = home ? game.home.team : game.away.team;
  const player = side?.player ?? postedPlayer(playerId, prior!.name, prior!.position, team, 5, vendorId);
  const opponent = home ? game.away.team : game.home.team;
  const season = seasonOfDate(game.date);
  const props = propsFor(game, vendorId, playerId, postedProps(input, game, vendorId));
  const group = defenseGroup(player.position);
  const gameLog = playerLog(vendorId, input, season, group);
  const priorLog = season === DEFAULT_SEASON ? playerLog(vendorId, input, PRIOR_SEASON, group).filter((item) => item.date < game.date) : [];
  const missedLog = missedGames(vendorId, input, season);
  const profiles = profilesFor(input, season);
  const defense = profiles.get(opponent.abbr) ?? null;
  const zoneRanks = zoneDefenseRanks(input, opponent.abbr, season);
  const ranks: OppRanks = {
    ...EMPTY_RANKS,
    dvp: dvpFor(input, season, group).get(`${game.date}|${opponent.abbr}`) ?? null,
    defRtg: defense?.season.radar.def ?? null,
    pace: defense?.season.radar.pace ?? null,
    rebAllowed: defense?.season.defense.reb.rank ?? null,
    zoneAtb3: zoneRanks.atb3 ?? null,
  };
  const seasonZones = zoneSplits(input.zones.filter((row) => row.playerId === vendorId && row.season === season), zoneRanks);
  const lastFive = new Set(gameLog.slice(-5).map((entry) => entry.date));
  const recentZones = zoneSplits(input.zones.filter((row) => row.playerId === vendorId && lastFive.has(row.date)), zoneRanks);
  const outs = (home ? source.rosters.home : source.rosters.away).injuries.filter((entry) => entry.status === "OUT");
  return {
    player,
    team,
    opponent,
    game,
    isHome: home,
    props,
    gameLog,
    priorLog,
    missedLog,
    upcoming: {
      gameId: game.id,
      date: game.date,
      opponentAbbr: opponent.abbr,
      isHome: home,
      restDays: restBefore(gameLog, game.date),
      projectedMin: null,
      projectedFga: null,
      oppRanks: ranks,
      teammatesOut: outs.map((entry) => entry.id),
    },
    shotProfile: {
      zones: { l5: recentZones, season: seasonZones },
      shotTypes: { l5: [], season: [] },
      playTypes: { l5: [], season: [] },
    },
    similar: similarPoints(opponent.abbr, player.positionGroup, vendorId, input, game.date, season),
    teammateOut: outs[0] ?? null,
    rosters: source.rosters,
  };
}

/** One night's props, with the featured line and its hit rate on the roster the board reads. */
export function buildRealMatchups(games: readonly Game[], input: RealResearchInput): GameMatchup[] {
  const profiles = profilesFor(input, games[0] ? seasonOfDate(games[0].date) : DEFAULT_SEASON);
  return games.map((game) => {
    const source = decorate(game, input);
    const posted = postedBench(game, input, source.rosters);
    const away = profiles.get(game.away.team.abbr) ?? null;
    const home = profiles.get(game.home.team.abbr) ?? null;
    return {
      rosters: {
        ...source.rosters,
        away: { ...source.rosters.away, bench: [...source.rosters.away.bench, ...posted.away] },
        home: { ...source.rosters.home, bench: [...source.rosters.home.bench, ...posted.home] },
      },
      comparison: away && home ? { away, home } : null,
      spotlightPlayer: source.rosters.away.starters[0]?.player ?? source.rosters.home.starters[0]?.player ?? posted.away[0]?.player ?? posted.home[0]?.player ?? null,
    };
  });
}

/**
 * Player props on one night that have a real sample, ranked by the caller.
 * A posted prop counts even when that night has no lineup yet: the player's
 * name and team come from the last box score on or before the game.
 */
export function buildRealLeaders(games: readonly Game[], input: RealResearchInput): LeaderRow[] {
  const rows: LeaderRow[] = [];
  for (const game of games) {
    const posted = input.props.filter((prop) => prop.date === game.date && prop.away === game.away.team.abbr && prop.home === game.home.team.abbr);
    const byPlayer = new Map<number, SavedProp[]>();
    for (const prop of posted) {
      const list = byPlayer.get(prop.playerId);
      if (list) list.push(prop);
      else byPlayer.set(prop.playerId, [prop]);
    }
    for (const [vendorId, mine] of byPlayer) {
      const slug = input.index.slugs.get(vendorId);
      const prior = lastAppearance(input.index.logs.get(vendorId) ?? [], game);
      if (!slug || !prior) continue;
      const team = prior.team === game.home.team.abbr ? game.home.team : game.away.team;
      const log = playerLog(vendorId, input, seasonOfDate(game.date), defenseGroup(prior.position)).filter((item) => item.date <= game.date);
      const minutes = log.length === 0 ? 0 : log.reduce((sum, item) => sum + item.min, 0) / log.length;
      if (log.length < MIN_SAMPLE || minutes < MIN_MINUTES) continue;
      const home = team.id === game.home.team.id;
      for (const prop of propsFor(game, vendorId, slug, mine)) {
        if (prop.line < MIN_LINE || prop.over.price === 0) continue;
        const values = log.map((item) => getStatValue(item, prop.stat));
        const hitRate = computeHitRate(values, prop.line);
        if (hitRate.total === 0) continue;
        const results = values.map((value) => value > prop.line);
        const label = `Over ${prop.line} ${STAT_FAMILIES[prop.stat].shortLabel}`;
        rows.push({
          id: `prop:${slug}:${prop.stat}:over:${prop.line}`,
          kind: "player",
          category: prop.stat === "PTS" || prop.stat === "REB" || prop.stat === "AST" || prop.stat === "3PM" ? prop.stat : "COMBO",
          name: prior.name,
          team,
          headshotKey: headshotFor(vendorId, prior.name),
          matchupLabel: `${home ? "vs" : "@"} ${home ? game.away.team.abbr : game.home.team.abbr}`,
          propLabel: label,
          slipShort: "OVER",
          position: listedPosition(prior.position),
          line: prop.line,
          averages: { season: mean(values), l5: mean(values.slice(-5)), l10: mean(values.slice(-10)) },
          slipTitle: `${prior.name} ${label}`,
          slipSubtitle: `${hitRate.hits}/${hitRate.total} this season`,
          gameId: game.id,
          date: game.date,
          hits: hitRate.hits,
          sample: hitRate.total,
          lastFive: results.slice(-5),
          lastTen: results.slice(-10),
          price: prop.over.price,
          book: prop.over.book,
          grade: null,
          target: { kind: "player", playerId: slug, stat: prop.stat },
        });
      }
    }
  }
  return rows.sort((a, b) => b.hits / b.sample - a.hits / a.sample || b.sample - a.sample || a.id.localeCompare(b.id));
}

/** Injury chips for a team from the saved report. A team with nobody listed is an empty list. */
export function injuriesFor(team: Team, input: RealResearchInput, season = DEFAULT_SEASON): InjuryReportEntry[] {
  return (input.index.injuries.get(team.abbr) ?? []).map((entry) => ({
    id: `inj-${entry.playerId}`,
    teamId: team.id,
    playerName: entry.name,
    position: entry.position === "C" ? "C" : entry.position.startsWith("G") ? "G" : "F",
    status: entry.status,
    injury: entry.description,
    impactNote: null,
    headshotKey: headshotFor(entry.playerId, entry.name),
    minutes: absenceMinutes(input.index.logs.get(entry.playerId) ?? [], season),
  }));
}

function decorate(game: Game, input: RealResearchInput) {
  const source = buildRealMatchupSource(game, input.index);
  const apply = (players: typeof source.rosters.away.starters) =>
    players.map((entry) => {
      const vendorId = vendorOf(input.index, entry.player.id);
      const props = vendorId === null ? [] : propsFor(game, vendorId, entry.player.id, postedProps(input, game, vendorId));
      const featured = props.find((prop) => prop.isFeatured) ?? null;
      const log = vendorId === null ? [] : playerLog(vendorId, input, seasonOfDate(game.date), defenseGroup(entry.player.position)).filter((item) => item.date <= game.date);
      const hits = featured ? computeHitRate(log.map((item) => getStatValue(item, featured.stat)), featured.line) : null;
      return { ...entry, featuredProp: featured, featuredHits: hits && hits.total > 0 ? { hits: hits.hits, total: hits.total } : null };
    });
  return {
    ...source,
    rosters: {
      ...source.rosters,
      away: { ...source.rosters.away, starters: apply(source.rosters.away.starters), bench: apply(source.rosters.away.bench) },
      home: { ...source.rosters.home, starters: apply(source.rosters.home.starters), bench: apply(source.rosters.home.bench) },
    },
  };
}

const propsByInput = new WeakMap<RealResearchInput, Map<string, SavedProp[]>>();

/** One player's posted props for one game. The first call indexes the file; the rest are a lookup. */
function postedProps(input: RealResearchInput, game: Game, vendorId: number): readonly SavedProp[] {
  let index = propsByInput.get(input);
  if (!index) {
    index = new Map();
    for (const prop of input.props) {
      const key = `${prop.date}|${prop.away}|${prop.home}|${prop.playerId}`;
      const list = index.get(key);
      if (list) list.push(prop);
      else index.set(key, [prop]);
    }
    propsByInput.set(input, index);
  }
  return index.get(`${game.date}|${game.away.team.abbr}|${game.home.team.abbr}|${vendorId}`) ?? [];
}

function propsFor(game: Game, vendorId: number, playerId: string, props: readonly SavedProp[]): PlayerProp[] {
  const mine = props.filter((prop) => prop.playerId === vendorId && prop.date === game.date && prop.away === game.away.team.abbr && prop.home === game.home.team.abbr);
  const featured = FEATURED.find((stat) => mine.some((prop) => prop.stat === stat)) ?? null;
  return mine.map((prop) => ({
    playerId,
    gameId: game.id,
    stat: prop.stat,
    line: prop.line,
    over: { price: prop.over, book: "FD" as const },
    under: { price: prop.under, book: "FD" as const },
    grade: null,
    isFeatured: prop.stat === featured,
  }));
}

function missedGame(team: string, away: string, home: string, date: string): MissedGame {
  const opponent = team === away ? home : away;
  return {
    id: `${date}-${opponent.toLowerCase()}`,
    date,
    opponentAbbr: opponent,
    opponentLogoKey: null,
    isHome: team === home,
  };
}

/**
 * Team games he did not play. A zero-minute line counts, and so does a boxed
 * team game that left him off the sheet, when it falls between his first and
 * last line for that team. Neither becomes a zero in the sample.
 */
function missedGames(vendorId: number, input: RealResearchInput, season: number): MissedGame[] {
  const rows = (input.index.logs.get(vendorId) ?? []).filter((row) => row.season === season);
  const missed = new Map<string, MissedGame>();
  const span = new Map<string, { first: string; last: string }>();
  const playedKeys = new Set<string>();
  for (const row of rows) {
    const bounds = span.get(row.team) ?? { first: row.date, last: row.date };
    if (row.date < bounds.first) bounds.first = row.date;
    if (row.date > bounds.last) bounds.last = row.date;
    span.set(row.team, bounds);
    if (played(row.min)) playedKeys.add(`${row.date}|${row.away}|${row.home}`);
    else missed.set(`${row.date}|${row.away}|${row.home}`, missedGame(row.team, row.away, row.home, row.date));
  }
  const seen = new Set<string>();
  for (const row of input.logs) {
    if (row.season !== season || (row.team !== row.away && row.team !== row.home)) continue;
    const bounds = span.get(row.team);
    if (!bounds || row.date < bounds.first || row.date > bounds.last) continue;
    const key = `${row.date}|${row.away}|${row.home}`;
    if (playedKeys.has(key) || missed.has(key) || seen.has(key)) continue;
    seen.add(key);
    missed.set(key, missedGame(row.team, row.away, row.home, row.date));
  }
  for (const key of playedKeys) missed.delete(key);
  return [...missed.values()].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
}

const usageByInput = new WeakMap<RealResearchInput, Map<string, Map<string, number>>>();
const NO_USAGE = new Map<string, number>();

/** Usage by date for one player. The advanced file is indexed once per saved input. */
function usageFor(input: RealResearchInput, vendorId: number, season: number): Map<string, number> {
  let index = usageByInput.get(input);
  if (!index) {
    index = new Map();
    for (const row of input.advanced) {
      if (row.usage === null || row.usage <= 0) continue;
      const key = `${row.season}|${row.playerId}`;
      const dates = index.get(key) ?? new Map<string, number>();
      dates.set(row.date, row.usage);
      index.set(key, dates);
    }
    usageByInput.set(input, index);
  }
  return index.get(`${season}|${vendorId}`) ?? NO_USAGE;
}

const absentByInput = new WeakMap<RealResearchInput, Map<string, readonly string[]>>();

/** Teammates on the sheet with zero minutes, by season, date and team. A missing minute is not an absence. */
function absencesFor(input: RealResearchInput): Map<string, readonly string[]> {
  const cached = absentByInput.get(input);
  if (cached) return cached;
  const byNight = new Map<string, string[]>();
  for (const row of input.logs) {
    if (row.min !== 0) continue;
    const slug = input.index.slugs.get(row.playerId);
    if (!slug) continue;
    const key = `${row.season}|${row.date}|${row.team}`;
    const list = byNight.get(key);
    if (list) {
      if (!list.includes(slug)) list.push(slug);
    } else byNight.set(key, [slug]);
  }
  for (const list of byNight.values()) list.sort();
  absentByInput.set(input, byNight);
  return byNight;
}

const dvpByInput = new WeakMap<RealResearchInput, Map<string, Map<string, number>>>();

/** Points the group scored on each team, ranked from games already played. */
function dvpFor(input: RealResearchInput, season: number, group: DefenseGroup): Map<string, number> {
  const key = `${season}|${group}`;
  let cache = dvpByInput.get(input);
  if (!cache) {
    cache = new Map();
    dvpByInput.set(input, cache);
  }
  const hit = cache.get(key);
  if (hit) return hit;
  const games = new Map<string, { date: string; away: string; home: string; sides: Set<string>; allowed: Map<string, number> }>();
  for (const row of input.logs) {
    if (row.season !== season || !played(row.min)) continue;
    const id = `${row.date}|${row.away}|${row.home}`;
    const game = games.get(id) ?? { date: row.date, away: row.away, home: row.home, sides: new Set<string>(), allowed: new Map<string, number>() };
    game.sides.add(row.team);
    if (defenseGroup(row.position) === group) {
      const defense = row.team === row.away ? row.home : row.away;
      game.allowed.set(defense, (game.allowed.get(defense) ?? 0) + row.pts);
    }
    games.set(id, game);
  }
  const nights: GroupPointsNight[] = [];
  for (const game of games.values()) {
    if (!game.sides.has(game.away) || !game.sides.has(game.home)) continue;
    nights.push({ date: game.date, team: game.away, points: game.allowed.get(game.away) ?? 0 });
    nights.push({ date: game.date, team: game.home, points: game.allowed.get(game.home) ?? 0 });
  }
  const ranks = enteringRanks(nights);
  cache.set(key, ranks);
  return ranks;
}

function playerLog(vendorId: number, input: RealResearchInput, season: number, group: DefenseGroup): PlayerGameLogEntry[] {
  const usage = usageFor(input, vendorId, season);
  const absences = absencesFor(input);
  const dvp = dvpFor(input, season, group);
  const self = input.index.slugs.get(vendorId) ?? "";
  const rows = (input.index.logs.get(vendorId) ?? []).filter((row) => row.season === season && played(row.min));
  let previous: string | null = null;
  return rows.map((row) => {
    const opponent = row.team === row.away ? row.home : row.away;
    const restDays = previous ? Math.max(0, daysBetween(previous, row.date) - 1) : 1;
    previous = row.date;
    const sat = absences.get(`${season}|${row.date}|${row.team}`) ?? [];
    return {
      id: `${row.date}-${opponent.toLowerCase()}`,
      date: row.date,
      opponentAbbr: opponent,
      opponentLogoKey: null,
      isHome: row.team === row.home,
      restDays,
      min: row.min ?? 0,
      pts: row.pts,
      reb: row.reb,
      ast: row.ast,
      threes: row.fg3m ?? 0,
      fgm: row.fgm ?? 0,
      fga: row.fga ?? 0,
      fg3m: row.fg3m ?? 0,
      fg3a: row.fg3a ?? 0,
      ftm: row.ftm ?? 0,
      fta: row.fta ?? 0,
      pf: row.pf ?? 0,
      usg: usage.get(row.date) ?? null,
      oppRanks: { ...EMPTY_RANKS, dvp: dvp.get(`${row.date}|${opponent}`) ?? null },
      teammatesOut: sat.filter((id) => id !== self),
    };
  });
}

const ZONE_TOKENS: Record<ShotZone, readonly string[]> = {
  paint: ["restricted_area", "in_the_paint_(non-ra)"],
  lc3: ["left_corner_3"],
  rc3: ["right_corner_3"],
  atb3: ["above_the_break_3"],
  mid: ["mid-range"],
};

const zoneRanksByInput = new WeakMap<RealResearchInput, Map<number, Map<string, Partial<Record<ShotZone, number>>>>>();

/** League rank of each team's zone field-goal percentage. Lower allowed percentage is rank 1. */
function zoneDefenseRanks(input: RealResearchInput, opponent: string, season: number): Partial<Record<ShotZone, number>> {
  let bySeason = zoneRanksByInput.get(input);
  if (!bySeason) {
    bySeason = new Map();
    zoneRanksByInput.set(input, bySeason);
  }
  let byTeam = bySeason.get(season);
  if (!byTeam) {
    byTeam = new Map();
    const rows = input.averages.filter((row) => row.season === season && row.category === "shooting" && row.type === "by_zone_opponent");
    for (const zone of ZONES) {
      const values = rows.flatMap((row) => {
        const value = zonePercent(row.stats, zone);
        return value === null ? [] : [{ team: row.team, value }];
      });
      for (const mine of values) {
        const ranks = byTeam.get(mine.team) ?? {};
        ranks[zone] = values.filter((row) => row.value < mine.value).length + 1;
        byTeam.set(mine.team, ranks);
      }
    }
    bySeason.set(season, byTeam);
  }
  return byTeam.get(opponent) ?? {};
}

function zonePercent(stats: Record<string, number>, zone: ShotZone): number | null {
  let fgm = 0;
  let fga = 0;
  let found = false;
  for (const token of ZONE_TOKENS[zone]) {
    const made = stats[`${token}_opp_fgm`] ?? stats[`${token}_fgm`];
    const attempts = stats[`${token}_opp_fga`] ?? stats[`${token}_fga`];
    if (made === undefined || attempts === undefined) continue;
    fgm += made;
    fga += attempts;
    found = true;
  }
  if (!found || fga <= 0) return null;
  return (fgm / fga) * 100;
}

function zoneSplits(rows: readonly SavedShotZone[], ranks: Partial<Record<ShotZone, number>>): ShotZoneSplit[] {
  const attempts = rows.reduce((sum, row) => sum + row.fga, 0);
  if (attempts === 0) return [];
  const splits = ZONES.flatMap((zone) => {
    const mine = rows.filter((row) => row.zone === zone);
    const fga = mine.reduce((sum, row) => sum + row.fga, 0);
    if (fga === 0) return [];
    const fgm = mine.reduce((sum, row) => sum + row.fgm, 0);
    return [{ zone, share: Math.round((fga / attempts) * 100), fgPct: Math.round((fgm / fga) * 1000) / 10, oppRank: ranks[zone] ?? null }];
  });
  const drift = 100 - splits.reduce((sum, row) => sum + row.share, 0);
  const first = splits[0];
  if (first && drift !== 0) first.share += drift;
  return splits;
}

interface SimilarSeed {
  playerId: number;
  date: string;
  playerName: string;
  teamAbbr: string;
  headshotKey: string | null;
  line: number;
  actual: number;
}

const similarByInput = new WeakMap<RealResearchInput, Map<string, SimilarSeed[]>>();

/**
 * Points props already grouped by the opponent they faced, newest first.
 * Built once; each player then takes the first five before his own tip.
 */
function similarSeeds(input: RealResearchInput): Map<string, SimilarSeed[]> {
  const cached = similarByInput.get(input);
  if (cached) return cached;
  const buckets = new Map<string, SimilarSeed[]>();
  for (const prop of input.props) {
    if (prop.stat !== "PTS") continue;
    const season = seasonOfDate(prop.date);
    const playedGame = (input.index.logs.get(prop.playerId) ?? []).find((row) => row.date === prop.date && row.season === season && played(row.min));
    if (!playedGame) continue;
    const faced = playedGame.team === prop.away ? prop.home : playedGame.team === prop.home ? prop.away : null;
    if (!faced) continue;
    const key = `${season}|${faced}|${groupOf(playedGame.position)}`;
    const seed: SimilarSeed = {
      playerId: prop.playerId,
      date: prop.date,
      playerName: playedGame.name,
      teamAbbr: playedGame.team,
      headshotKey: headshotFor(prop.playerId, playedGame.name),
      line: prop.line,
      actual: playedGame.pts,
    };
    const list = buckets.get(key);
    if (list) list.push(seed);
    else buckets.set(key, [seed]);
  }
  for (const list of buckets.values()) list.sort((a, b) => b.date.localeCompare(a.date));
  similarByInput.set(input, buckets);
  return buckets;
}

function similarPoints(opponent: string, group: PositionGroup, vendorId: number, input: RealResearchInput, before: string, season: number): PlayerResearch["similar"] {
  const found: PlayerResearch["similar"] = [];
  for (const row of similarSeeds(input).get(`${season}|${opponent}|${group}`) ?? []) {
    if (row.playerId === vendorId || row.date >= before) continue;
    found.push({
      playerId: input.index.slugs.get(row.playerId) ?? `player-${row.playerId}`,
      date: row.date,
      playerName: row.playerName,
      teamAbbr: row.teamAbbr,
      headshotKey: row.headshotKey,
      line: row.line,
      actual: row.actual,
    });
    if (found.length === 5) break;
  }
  return found;
}

function groupOf(position: string): PositionGroup {
  return defenseGroup(position);
}

const slugByIndex = new WeakMap<GoatIndex, Map<string, number>>();

function vendorOf(index: GoatIndex, playerId: string): number | null {
  let reverse = slugByIndex.get(index);
  if (!reverse) {
    reverse = new Map();
    for (const [vendorId, slug] of index.slugs) if (!reverse.has(slug)) reverse.set(slug, vendorId);
    slugByIndex.set(index, reverse);
  }
  return reverse.get(playerId) ?? null;
}

const profilesByInput = new WeakMap<RealResearchInput, Map<number, Map<string, TeamProfile>>>();

/** League profiles for one saved input and season. The log scan runs once. */
function profilesFor(input: RealResearchInput, season: SeasonYear): Map<string, TeamProfile> {
  let bySeason = profilesByInput.get(input);
  if (!bySeason) {
    bySeason = new Map();
    profilesByInput.set(input, bySeason);
  }
  const hit = bySeason.get(season);
  if (hit) return hit;
  const profiles = teamProfiles(input.averages, input.logs, input.advanced, season);
  bySeason.set(season, profiles);
  return profiles;
}

/** The latest box score for this game's two teams on or before the tip. */
function lastAppearance(rows: readonly SavedPlayerGame[], game: Game): SavedPlayerGame | null {
  const season = seasonOfDate(game.date);
  for (let index = rows.length - 1; index >= 0; index--) {
    const row = rows[index];
    if (!row || row.date > game.date || row.season !== season) continue;
    if (row.team === game.away.team.abbr || row.team === game.home.team.abbr) return row;
  }
  return null;
}

const BLANK_LINE: SampleLine = { averages: null, games: 0 };
const BLANK_SAMPLES = Object.fromEntries(MATCHUP_SAMPLES.map((key) => [key, BLANK_LINE])) as Record<MatchupSample, SampleLine>;

/** A player with a posted prop and no seat in the lineup. The row shows the prop; the averages are his log. */
function postedPlayer(id: string, name: string, position: string, team: Team, depthOrder: number, vendorId: number): Player {
  const listed = listedPosition(position);
  const matchupPosition = listed === "PG" || listed === "SG" || listed === "SF" || listed === "PF" || listed === "C" ? listed : listed === "F" ? "SF" : "SG";
  return {
    id,
    leagueId: "nba",
    teamId: team.id,
    name,
    position: listed,
    matchupPosition,
    positionGroup: groupOf(listed),
    role: "bench",
    depthOrder,
    headshotKey: headshotFor(vendorId, name),
  };
}

function postedBench(
  game: Game,
  input: RealResearchInput,
  rosters: { away: { starters: readonly RotationPlayer[]; bench: readonly RotationPlayer[] }; home: { starters: readonly RotationPlayer[]; bench: readonly RotationPlayer[] } },
): { away: RotationPlayer[]; home: RotationPlayer[] } {
  const seated = new Set([...rosters.away.starters, ...rosters.away.bench, ...rosters.home.starters, ...rosters.home.bench].map((entry) => entry.player.id));
  const byPlayer = new Map<number, SavedProp[]>();
  for (const prop of input.props) {
    if (prop.date !== game.date || prop.away !== game.away.team.abbr || prop.home !== game.home.team.abbr) continue;
    const list = byPlayer.get(prop.playerId);
    if (list) list.push(prop);
    else byPlayer.set(prop.playerId, [prop]);
  }
  const away: RotationPlayer[] = [];
  const home: RotationPlayer[] = [];
  for (const [vendorId, mine] of byPlayer) {
    const slug = input.index.slugs.get(vendorId);
    const prior = lastAppearance(input.index.logs.get(vendorId) ?? [], game);
    if (!slug || !prior || seated.has(slug)) continue;
    const onHome = prior.team === game.home.team.abbr;
    const team = onHome ? game.home.team : game.away.team;
    const side = onHome ? home : away;
    const player = postedPlayer(slug, prior.name, prior.position, team, side.length + 5, vendorId);
    const log = playerLog(vendorId, input, seasonOfDate(game.date), defenseGroup(prior.position)).filter((item) => item.date <= game.date);
    const props = propsFor(game, vendorId, slug, mine);
    const featured = props.find((prop) => prop.isFeatured) ?? null;
    const hits = featured ? computeHitRate(log.map((item) => getStatValue(item, featured.stat)), featured.line) : null;
    side.push({
      player,
      averages: { l3: statLine(log.slice(-3)), l5: statLine(log.slice(-5)), season: statLine(log) },
      samples: BLANK_SAMPLES,
      featuredProp: featured,
      featuredHits: hits && hits.total > 0 ? hits : null,
    });
  }
  return { away, home };
}

function statLine(rows: readonly { pts: number; reb: number; ast: number }[]): StatAverages {
  if (rows.length === 0) return { pts: 0, reb: 0, ast: 0 };
  const mean = (pick: (row: { pts: number; reb: number; ast: number }) => number) => Math.round((rows.reduce((sum, row) => sum + pick(row), 0) / rows.length) * 10) / 10;
  return { pts: mean((row) => row.pts), reb: mean((row) => row.reb), ast: mean((row) => row.ast) };
}

function listedPosition(position: string): Position {
  const key = position.trim().toUpperCase();
  if (key === "PG" || key === "SG" || key === "SF" || key === "PF" || key === "C" || key === "G" || key === "F") return key;
  if (key.startsWith("G")) return "G";
  if (key.startsWith("C")) return "C";
  return "F";
}

function restBefore(log: readonly PlayerGameLogEntry[], date: string): number {
  const previous = [...log].reverse().find((entry) => entry.date < date);
  return previous ? Math.max(0, daysBetween(previous.date, date) - 1) : 1;
}

function daysBetween(start: string, end: string): number {
  const from = Date.parse(`${start}T00:00:00Z`);
  const to = Date.parse(`${end}T00:00:00Z`);
  return Math.round((to - from) / 86_400_000);
}

function mean(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}
