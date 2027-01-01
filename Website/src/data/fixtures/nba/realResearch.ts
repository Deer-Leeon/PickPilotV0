import type {
  Game,
  GameMatchup,
  GameRosters,
  InjuryReportEntry,
  LeaderRow,
  MissedGame,
  OppRanks,
  PlayerGameLogEntry,
  RankWindowPack,
  RankWindows,
  PlayerProp,
  PlayerResearch,
  PositionGroup,
  ShotZoneSplit,
  StatId,
  Team,
  TeamProfile,
} from "../../types";
import { defenseGroup, enteringRankWindows, pointsRankBefore, type DefenseGroup, type GroupPointsNight } from "@/lib/research/oppRanks";
import { DEFAULT_SEASON, OLDER_SEASON, PRIOR_SEASON, seasonOfDate, type SeasonYear } from "@/lib/season";
import { computeHitRate } from "@/lib/research/hitRate";
import { isPickem, savedPropBook } from "@/lib/research/propBooks";
import { pickLabel, pickShort } from "@/lib/research/propWording";
import { statDefenseWindows } from "@/lib/research/statDefense";
import { allowedAttemptNights, defenseRatingNights, paceNights, pullUpNights, zoneNights } from "@/lib/research/filterNights";
import { EMPTY_FILTER_RANKS, FILTER_RANK_KEYS, RANK_WINDOW_SIZE, enteringValueRankWindows, packFilterRanks, rankBefore, type FilterRankKey, type FilterRanks, type RankWindow } from "@/lib/research/oppFilterRanks";
import { isCoreStat, statValues, type BoxScoreStats, type ExtraStats } from "@/lib/research/stats";
import { playTypeRanks } from "@/lib/research/playTypeRanks";
import { teamProfiles } from "@/lib/research/teamProfiles";
import type { SavedAdvanced, SavedProp, SavedShotZone, SavedTeamAverage, SavedTracking, ShotZone } from "./realGoatFeeds";
import type { SavedPlayType } from "./nbaPlayTypes";
import type { SavedPlayerGame } from "./realGoat";
import type { RealScheduleRow } from "./realSchedule";
import { played } from "./realGoat";
import { headshotFor } from "./headshots";
import { buildRealMatchupSource, injuryEntry, type GoatIndex } from "./realMatchup";
import { addedEntry, extraBench, lastAppearance, listedClub, listedPosition, postedPlayer } from "./realRoster";

const FEATURED: readonly StatId[] = ["PTS", "REB", "AST", "3PM", "PRA", "PA", "PR", "RA"];
const ZONES = ["paint", "lc3", "rc3", "atb3", "mid"] as const;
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
  tracking: readonly SavedTracking[];
  schedule: readonly RealScheduleRow[];
  playTypes: readonly SavedPlayType[];
}

const sourcesByGame = new WeakMap<RealResearchInput, Map<string, ReturnType<typeof buildRealMatchupSource>>>();

function matchupSource(game: Game, input: RealResearchInput) {
  let cache = sourcesByGame.get(input);
  if (!cache) {
    cache = new Map();
    sourcesByGame.set(input, cache);
  }
  const key = `${game.date}|${game.id}`;
  const saved = cache.get(key);
  if (saved) return saved;
  const source = buildRealMatchupSource(game, input.index);
  cache.set(key, source);
  return source;
}

const zonesByPlayer = new WeakMap<RealResearchInput, Map<number, SavedShotZone[]>>();

/** One player's shot-zone rows. The first call indexes the file; the rest are a lookup. */
function zonesOf(input: RealResearchInput, vendorId: number): readonly SavedShotZone[] {
  let index = zonesByPlayer.get(input);
  if (!index) {
    index = new Map();
    for (const row of input.zones) {
      const list = index.get(row.playerId);
      if (list) list.push(row);
      else index.set(row.playerId, [row]);
    }
    zonesByPlayer.set(input, index);
  }
  return index.get(vendorId) ?? [];
}

/** The roster, props, log, and shot zones for one saved player in one saved game. */
export function buildRealResearch(game: Game, playerId: string, input: RealResearchInput): PlayerResearch | null {
  const source = matchupSource(game, input);
  const vendorId = vendorOf(input.index, playerId);
  if (vendorId === null) return null;
  const side = [...source.rosters.away.starters, ...source.rosters.away.bench, ...source.rosters.home.starters, ...source.rosters.home.bench].find(
    (entry) => entry.player.id === playerId,
  );
  const marked = side ? null : addedEntry(game, input, vendorId);
  const club = side || marked ? null : listedClub(game, input.index, vendorId);
  const prior = side || marked || club ? null : lastAppearance(input.index.logs.get(vendorId) ?? [], game);
  const found = side?.player ?? (marked ? { teamId: marked.team.id, name: marked.entry.name, position: marked.entry.position } : club ? { teamId: club.team.id, name: club.name, position: club.position } : prior ? { teamId: prior.team === game.home.team.abbr ? game.home.team.id : game.away.team.id, name: prior.name, position: prior.position } : null);
  if (!found) return null;
  const home = found.teamId === game.home.team.id;
  const team = home ? game.home.team : game.away.team;
  const player = side?.player ?? postedPlayer(playerId, found.name, found.position, team, 5, vendorId);
  const opponent = home ? game.away.team : game.home.team;
  const season = seasonOfDate(game.date);
  const props = propsFor(game, vendorId, playerId, postedProps(input, game, vendorId));
  const group = defenseGroup(player.position);
  const gameLog = playerLog(vendorId, input, season, group, true);
  const priorLog = season === DEFAULT_SEASON ? playerLog(vendorId, input, PRIOR_SEASON, group, true).filter((item) => item.date < game.date) : [];
  const olderLog = season === DEFAULT_SEASON ? playerLog(vendorId, input, OLDER_SEASON, group, true).filter((item) => item.date < game.date) : [];
  const missedLog = missedGames(vendorId, input, season);
  const profiles = profilesFor(input, season);
  const defense = profiles.get(opponent.abbr) ?? null;
  const zoneRanks = zoneDefenseRanks(input, opponent.abbr, season);
  const tonight = tonightRanks(input, season, game.date, opponent.abbr);
  const ranks: OppRanks = {
    ...EMPTY_RANKS,
    dvp: pointsRankBefore(dvpNights(input, season, group), game.date, opponent.abbr),
    defRtg: tonight.defRtg,
    pace: tonight.pace,
    pullUp: tonight.pullUp,
    rebAllowed: defense?.season.defense.reb.rank ?? null,
    zoneAtb3: tonight.atb3 ?? zoneRanks.atb3 ?? null,
    zoneRim: tonight.ra,
  };
  const zones = zonesOf(input, vendorId);
  const seasonZones = zoneSplits(zones.filter((row) => row.season === season), zoneRanks);
  const lastFive = new Set(gameLog.slice(-5).map((entry) => entry.date));
  const recentZones = zoneSplits(zones.filter((row) => lastFive.has(row.date)), zoneRanks);
  const def = defenseFor(input, season, group).get(`${game.date}|${opponent.abbr}`);
  const outs = (home ? source.rosters.home : source.rosters.away).injuries.filter((entry) => entry.status === "OUT" && entry.playerId !== playerId);
  return {
    player,
    team,
    opponent,
    game,
    isHome: home,
    props,
    gameLog,
    priorLog,
    olderLog,
    missedLog,
    upcoming: {
      gameId: game.id,
      date: game.date,
      opponentAbbr: opponent.abbr,
      isHome: home,
      restDays: teamRest(input, season, team.abbr, game.date),
      projectedMin: null,
      projectedFga: null,
      oppRanks: ranks,
      ...(def ? { def } : {}),
      ranks: packFilterRanks(tonight),
      ...playRanksOf(input, season, opponent.abbr),
      ...playRanksDate(input, season),
      rankWindows: tonightWindows(input, season, group, game.date, opponent.abbr),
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
        const core = isCoreStat(prop.stat);
        if ((core && prop.line < MIN_LINE) || (prop.over.price === 0 && !isPickem(prop.over.book))) continue;
        const values = statValues(log, prop.stat);
        const hitRate = computeHitRate(values, prop.line);
        if (hitRate.total === 0 || (!core && values.length < MIN_SAMPLE)) continue;
        const results = values.map((value) => value > prop.line);
        const worded = { ...prop, book: prop.over.book };
        const label = pickLabel(worded);
        rows.push({
          id: `prop:${slug}:${prop.stat}:over:${prop.line}`,
          kind: "player",
          category: !core || prop.stat === "PTS" || prop.stat === "REB" || prop.stat === "AST" || prop.stat === "3PM" ? prop.stat : "COMBO",
          name: prior.name,
          team,
          headshotKey: headshotFor(vendorId, prior.name),
          matchupLabel: `${home ? "vs" : "@"} ${home ? game.away.team.abbr : game.home.team.abbr}`,
          propLabel: label,
          slipShort: pickShort(worded),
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
  return (input.index.injuries.get(team.abbr) ?? []).map((entry) => injuryEntry(entry, team, input.index, season));
}

function decorate(game: Game, input: RealResearchInput) {
  const source = buildRealMatchupSource(game, input.index);
  const apply = (players: typeof source.rosters.away.starters) =>
    players.map((entry) => {
      const vendorId = vendorOf(input.index, entry.player.id);
      const props = vendorId === null ? [] : propsFor(game, vendorId, entry.player.id, postedProps(input, game, vendorId));
      const featured = props.find((prop) => prop.isFeatured) ?? null;
      const log = vendorId === null ? [] : playerLog(vendorId, input, seasonOfDate(game.date), defenseGroup(entry.player.position)).filter((item) => item.date <= game.date);
      const hits = featured ? computeHitRate(statValues(log, featured.stat), featured.line) : null;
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
    over: { price: prop.over, book: savedPropBook(prop) },
    under: prop.under === null ? null : { price: prop.under, book: savedPropBook(prop) },
    ...(prop.milestone ? { milestone: true as const } : {}),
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

const sidesByInput = new WeakMap<RealResearchInput, { with: Map<string, readonly string[]>; out: Map<string, readonly string[]> }>();

/**
 * Who played and who sat, by season, date and team. A teammate counts only
 * between his first and last box row for that club. Missing from the sheet,
 * a blank minute and zero minutes are all absences. A played row wins over a
 * zero-minute ghost the same night.
 */
function sidesFor(input: RealResearchInput): { with: Map<string, readonly string[]>; out: Map<string, readonly string[]> } {
  const cached = sidesByInput.get(input);
  if (cached) return cached;
  type Span = { slug: string; first: string; last: string; played: Set<string> };
  const teams = new Map<string, { dates: Set<string>; players: Map<number, Span> }>();
  for (const row of input.logs) {
    const slug = input.index.slugs.get(row.playerId);
    if (!slug) continue;
    const teamKey = `${row.season}|${row.team}`;
    let team = teams.get(teamKey);
    if (!team) {
      team = { dates: new Set(), players: new Map() };
      teams.set(teamKey, team);
    }
    team.dates.add(row.date);
    const span = team.players.get(row.playerId) ?? { slug, first: row.date, last: row.date, played: new Set<string>() };
    if (row.date < span.first) span.first = row.date;
    if (row.date > span.last) span.last = row.date;
    if (played(row.min)) span.played.add(row.date);
    team.players.set(row.playerId, span);
  }
  const withMap = new Map<string, readonly string[]>();
  const outMap = new Map<string, readonly string[]>();
  for (const [teamKey, team] of teams) {
    const cut = teamKey.indexOf("|");
    const season = teamKey.slice(0, cut);
    const abbr = teamKey.slice(cut + 1);
    for (const date of team.dates) {
      const withIds: string[] = [];
      const outIds: string[] = [];
      for (const span of team.players.values()) {
        if (date < span.first || date > span.last) continue;
        (span.played.has(date) ? withIds : outIds).push(span.slug);
      }
      withIds.sort();
      outIds.sort();
      const key = `${season}|${date}|${abbr}`;
      withMap.set(key, withIds);
      outMap.set(key, outIds);
    }
  }
  const packed = { with: withMap, out: outMap };
  sidesByInput.set(input, packed);
  return packed;
}

const dvpNightsByInput = new WeakMap<RealResearchInput, Map<string, GroupPointsNight[]>>();
const dvpByInput = new WeakMap<RealResearchInput, Map<string, Map<string, number>>>();

function dvpNights(input: RealResearchInput, season: number, group: DefenseGroup): GroupPointsNight[] {
  const key = `${season}|${group}`;
  let cache = dvpNightsByInput.get(input);
  if (!cache) {
    cache = new Map();
    dvpNightsByInput.set(input, cache);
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
  cache.set(key, nights);
  return nights;
}

/** Points the group scored on each team, ranked from games already played. */
function windowKey(recent?: number): RankWindow {
  if (recent === 5) return "l5";
  if (recent === 10) return "l10";
  if (recent === 15) return "l15";
  return "all";
}

function dvpFor(input: RealResearchInput, season: number, group: DefenseGroup, recent?: number): Map<string, number> {
  const key = `${season}|${group}|${recent ?? "all"}`;
  let cache = dvpByInput.get(input);
  if (!cache) {
    cache = new Map();
    dvpByInput.set(input, cache);
  }
  const hit = cache.get(key);
  if (hit) return hit;
  const windows = enteringRankWindows(dvpNights(input, season, group), clubNights(input, season));
  for (const window of ["all", "l5", "l10", "l15"] as const) cache.set(`${season}|${group}|${window === "all" ? "all" : window.slice(1)}`, windows[window]);
  return cache.get(key) ?? windows[windowKey(recent)];
}

/** The counts beyond the first four that a saved row holds. */
function extraStats(row: SavedPlayerGame): ExtraStats {
  const { q1, q2 } = row;
  return {
    ...(row.fta === null ? {} : { fta: row.fta }),
    ...(row.pf === null ? {} : { pf: row.pf }),
    ...(row.tov === null ? {} : { tov: row.tov }),
    ...(row.stl === undefined ? {} : { stl: row.stl, blk: row.blk }),
    ...(q1 ? { q1p: q1[0], q1r: q1[1], q1a: q1[2] } : {}),
    ...(q1 || q2 ? { h1p: (q1?.[0] ?? 0) + (q2?.[0] ?? 0) } : {}),
  };
}

const defenseByInput = new WeakMap<RealResearchInput, Map<string, Map<string, string>>>();

/** Every other stat the group recorded on each team, ranked from games already played. */
function defenseFor(input: RealResearchInput, season: number, group: DefenseGroup, recent?: number): Map<string, string> {
  const key = `${season}|${group}|${recent ?? "all"}`;
  let cache = defenseByInput.get(input);
  if (!cache) {
    cache = new Map();
    defenseByInput.set(input, cache);
  }
  let ranks = cache.get(key);
  if (!ranks) {
    const windows = statDefenseWindows(
      input.logs.flatMap((row) => {
        if (row.season !== season || !played(row.min)) return [];
        const box: BoxScoreStats = { pts: row.pts, reb: row.reb, ast: row.ast, threes: row.fg3m ?? 0, ...extraStats(row) };
        return [{ date: row.date, away: row.away, home: row.home, team: row.team, position: row.position, box }];
      }),
      group,
    );
    cache.set(`${season}|${group}|all`, windows.all);
    cache.set(`${season}|${group}|5`, windows.l5);
    cache.set(`${season}|${group}|10`, windows.l10);
    cache.set(`${season}|${group}|15`, windows.l15);
    ranks = cache.get(key);
  }
  return ranks ?? new Map();
}

function playerLog(vendorId: number, input: RealResearchInput, season: number, group: DefenseGroup, ranked = false): PlayerGameLogEntry[] {
  const defense = ranked ? defenseFor(input, season, group) : null;
  const usage = usageFor(input, vendorId, season);
  const tracking = trackingFor(input, vendorId, season);
  const sides = sidesFor(input);
  const dvp = dvpFor(input, season, group);
  const self = input.index.slugs.get(vendorId) ?? "";
  const rows = (input.index.logs.get(vendorId) ?? []).filter((row) => row.season === season && played(row.min));
  return rows.map((row) => {
    const opponent = row.team === row.away ? row.home : row.away;
    const restDays = teamRest(input, season, row.team, row.date);
    const night = `${season}|${row.date}|${row.team}`;
    const sat = sides.out.get(night) ?? [];
    const withHim = sides.with.get(night) ?? [];
    const def = defense?.get(`${row.date}|${opponent}`);
    const game = scheduleGame(input, row.date, row.away, row.home);
    const home = row.team === row.home;
    const tracked = tracking.get(row.date);
    const packed = ranked ? packFilterRanks(ranksOn(input, season, row.date, opponent)) : undefined;
    const windows = ranked ? logWindows(input, season, group, row.date, opponent) : undefined;
    return {
      id: `${row.date}-${opponent.toLowerCase()}`,
      date: row.date,
      opponentAbbr: opponent,
      opponentLogoKey: null,
      isHome: home,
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
      fta: row.fta,
      pf: row.pf,
      ...extraStats(row),
      usg: usage.get(row.date) ?? null,
      oppRanks: { ...EMPTY_RANKS, dvp: dvp.get(`${row.date}|${opponent}`) ?? null },
      ...(def ? { def } : {}),
      ...(packed ? { ranks: packed } : {}),
      ...(windows ? { rankWindows: windows } : {}),
      ...(ranked ? playRanksOf(input, season, opponent) : {}),
      ...(game && typeof game.postseason === "boolean" ? { postseason: game.postseason } : {}),
      teamScore: game ? (home ? game.homeScore : game.awayScore) : null,
      oppScore: game ? (home ? game.awayScore : game.homeScore) : null,
      drives: tracked?.drives ?? null,
      timeOfPoss: tracked?.timeOfPoss ?? null,
      teammatesOut: sat.filter((id) => id !== self),
      teammatesWith: withHim.filter((id) => id !== self),
    };
  });
}

const playRanksByInput = new WeakMap<RealResearchInput, Map<number, Map<string, string>>>();

/** The opponent's season ranks by play type. A playoff game reads that season's regular-season ranks. Empty when none were saved. */
function playRanksOf(input: RealResearchInput, season: number, team: string): { playRanks?: string } {
  let bySeason = playRanksByInput.get(input);
  if (!bySeason) {
    bySeason = new Map();
    playRanksByInput.set(input, bySeason);
  }
  const ranks = bySeason.get(season) ?? playTypeRanks(input.playTypes, season);
  bySeason.set(season, ranks);
  const packed = ranks.get(team);
  return packed ? { playRanks: packed } : {};
}

/** The oldest day any of the season's play types was read. */
function playRanksDate(input: RealResearchInput, season: number): { playRanksAsOf?: string } {
  const asOf = input.playTypes.flatMap((row) => (row.season === season ? [row.asOf] : [])).sort()[0];
  return asOf ? { playRanksAsOf: asOf } : {};
}

const trackingByInput = new WeakMap<RealResearchInput, Map<string, Map<string, SavedTracking>>>();
const NO_TRACKING = new Map<string, SavedTracking>();

function trackingFor(input: RealResearchInput, vendorId: number, season: number): Map<string, SavedTracking> {
  let index = trackingByInput.get(input);
  if (!index) {
    index = new Map();
    for (const row of input.tracking) {
      const key = `${row.season}|${row.playerId}`;
      const dates = index.get(key) ?? new Map<string, SavedTracking>();
      dates.set(row.date, row);
      index.set(key, dates);
    }
    trackingByInput.set(input, index);
  }
  return index.get(`${season}|${vendorId}`) ?? NO_TRACKING;
}

const scheduleByInput = new WeakMap<RealResearchInput, Map<string, RealScheduleRow>>();

function scheduleGame(input: RealResearchInput, date: string, away: string, home: string): RealScheduleRow | undefined {
  let index = scheduleByInput.get(input);
  if (!index) {
    index = new Map();
    for (const row of input.schedule) index.set(`${row.date}|${row.away}|${row.home}`, row);
    scheduleByInput.set(input, index);
  }
  return index.get(`${date}|${away}|${home}`);
}

const teamDatesByInput = new WeakMap<RealResearchInput, Map<string, string[]>>();

/** Dates the team played, from the saved schedule when it has them. */
function teamDates(input: RealResearchInput, season: number, team: string): string[] {
  let index = teamDatesByInput.get(input);
  if (!index) {
    index = new Map();
    const source = input.schedule.length > 0 ? input.schedule : input.logs.map((row) => ({ date: row.date, away: row.away, home: row.home, season: row.season }));
    for (const row of source) {
      const year = "season" in row && typeof row.season === "number" ? row.season : DEFAULT_SEASON;
      for (const club of [row.away, row.home]) {
        const key = `${year}|${club}`;
        const dates = index.get(key) ?? [];
        if (!dates.includes(row.date)) dates.push(row.date);
        index.set(key, dates);
      }
    }
    for (const dates of index.values()) dates.sort();
    teamDatesByInput.set(input, index);
  }
  return index.get(`${season}|${team}`) ?? [];
}

/** Rest days before this date, from the team schedule, including a night he missed. */
function teamRest(input: RealResearchInput, season: number, team: string, date: string): number {
  const previous = [...teamDates(input, season, team)].reverse().find((day) => day < date);
  return previous ? Math.max(0, daysBetween(previous, date) - 1) : 1;
}

const filterNightsByInput = new WeakMap<RealResearchInput, Map<string, Record<FilterRankKey, Map<string, number>>>>();
const filterNightRowsByInput = new WeakMap<RealResearchInput, Map<number, Record<FilterRankKey, { date: string; team: string; value: number }[]>>>();

function filterNightRows(input: RealResearchInput, season: number): Record<FilterRankKey, { date: string; team: string; value: number }[]> {
  let bySeason = filterNightRowsByInput.get(input);
  if (!bySeason) {
    bySeason = new Map();
    filterNightRowsByInput.set(input, bySeason);
  }
  const hit = bySeason.get(season);
  if (hit) return hit;
  const logs = input.logs.filter((row) => row.season === season);
  const advanced = input.advanced.filter((row) => row.season === season);
  const tracking = input.tracking.filter((row) => row.season === season);
  const zones = input.zones.filter((row) => row.season === season);
  const games =
    input.schedule.length > 0
      ? input.schedule.filter((row) => (row.season ?? DEFAULT_SEASON) === season)
      : [...new Map(logs.map((row) => [`${row.date}|${row.away}|${row.home}`, { date: row.date, away: row.away, home: row.home }])).values()];
  const rows: Record<FilterRankKey, { date: string; team: string; value: number }[]> = {
    defRtg: defenseRatingNights(
      advanced.map((row) => ({ date: row.date, team: row.team, playerId: row.playerId, defRating: row.defRating ?? null })),
      logs.map((row) => ({ date: row.date, team: row.team, playerId: row.playerId, min: row.min })),
    ),
    pace: paceNights(advanced),
    pullUp: pullUpNights(tracking, games),
    fg3a: allowedAttemptNights(logs, "fg3a"),
    fta: allowedAttemptNights(logs, "fta"),
    atb3: zoneNights(zones, "atb3", games),
    mid: zoneNights(zones, "mid", games),
    paint: zoneNights(zones, "paint", games),
    ra: zoneNights(zones, "ra", games),
  };
  bySeason.set(season, rows);
  return rows;
}

/** Both clubs in every saved game of a season, and the nights to rank them on. */
function clubNights(input: RealResearchInput, season: number): { date: string; team: string }[] {
  const games = input.schedule.length > 0 ? input.schedule.filter((row) => (row.season ?? DEFAULT_SEASON) === season && row.status === "final") : input.logs.filter((row) => row.season === season);
  return games.flatMap(({ date, away, home }) => [{ date, team: away }, { date, team: home }]);
}

function filterRanksFor(input: RealResearchInput, season: number, recent?: number): Record<FilterRankKey, Map<string, number>> {
  let bySeason = filterNightsByInput.get(input);
  if (!bySeason) {
    bySeason = new Map();
    filterNightsByInput.set(input, bySeason);
  }
  const key = `${season}|${recent ?? "all"}`;
  const hit = bySeason.get(key);
  if (hit) return hit;
  const nights = filterNightRows(input, season);
  const windows = Object.fromEntries(FILTER_RANK_KEYS.map((name) => [name, enteringValueRankWindows(nights[name], clubNights(input, season))])) as Record<FilterRankKey, Record<RankWindow, Map<string, number>>>;
  for (const window of ["all", "l5", "l10", "l15"] as const) {
    bySeason.set(`${season}|${window === "all" ? "all" : window.slice(1)}`, Object.fromEntries(FILTER_RANK_KEYS.map((name) => [name, windows[name][window]])) as Record<FilterRankKey, Map<string, number>>);
  }
  return bySeason.get(key)!;
}

function ranksOn(input: RealResearchInput, season: number, date: string, team: string, recent?: number): FilterRanks {
  const ranks = filterRanksFor(input, season, recent);
  const packed = { ...EMPTY_FILTER_RANKS };
  for (const key of FILTER_RANK_KEYS) packed[key] = ranks[key].get(`${date}|${team}`) ?? null;
  return packed;
}

const tonightFilterByInput = new WeakMap<RealResearchInput, Map<string, FilterRanks>>();

function tonightRanks(input: RealResearchInput, season: number, date: string, team: string, recent?: number): FilterRanks {
  let cache = tonightFilterByInput.get(input);
  if (!cache) {
    cache = new Map();
    tonightFilterByInput.set(input, cache);
  }
  const key = `${season}|${date}|${team}|${recent ?? "all"}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const nights = filterNightRows(input, season);
  const packed = { ...EMPTY_FILTER_RANKS };
  for (const name of FILTER_RANK_KEYS) packed[name] = rankBefore(nights[name], date, team, recent ?? 5, 15, recent);
  cache.set(key, packed);
  return packed;
}

function windowPack(dvp: number | null, ranks: FilterRanks, def: string | undefined): RankWindowPack {
  return { dvp, ranks: packFilterRanks(ranks), ...(def ? { def } : {}) };
}

function logWindows(input: RealResearchInput, season: number, group: DefenseGroup, date: string, team: string): RankWindows {
  return {
    l5: windowPack(dvpFor(input, season, group, RANK_WINDOW_SIZE.l5).get(`${date}|${team}`) ?? null, ranksOn(input, season, date, team, RANK_WINDOW_SIZE.l5), defenseFor(input, season, group, RANK_WINDOW_SIZE.l5).get(`${date}|${team}`)),
    l10: windowPack(dvpFor(input, season, group, RANK_WINDOW_SIZE.l10).get(`${date}|${team}`) ?? null, ranksOn(input, season, date, team, RANK_WINDOW_SIZE.l10), defenseFor(input, season, group, RANK_WINDOW_SIZE.l10).get(`${date}|${team}`)),
    l15: windowPack(dvpFor(input, season, group, RANK_WINDOW_SIZE.l15).get(`${date}|${team}`) ?? null, ranksOn(input, season, date, team, RANK_WINDOW_SIZE.l15), defenseFor(input, season, group, RANK_WINDOW_SIZE.l15).get(`${date}|${team}`)),
  };
}

function tonightWindows(input: RealResearchInput, season: number, group: DefenseGroup, date: string, team: string): RankWindows {
  const nights = dvpNights(input, season, group);
  return {
    l5: windowPack(pointsRankBefore(nights, date, team, RANK_WINDOW_SIZE.l5, 15, RANK_WINDOW_SIZE.l5), tonightRanks(input, season, date, team, RANK_WINDOW_SIZE.l5), defenseFor(input, season, group, RANK_WINDOW_SIZE.l5).get(`${date}|${team}`)),
    l10: windowPack(pointsRankBefore(nights, date, team, RANK_WINDOW_SIZE.l10, 15, RANK_WINDOW_SIZE.l10), tonightRanks(input, season, date, team, RANK_WINDOW_SIZE.l10), defenseFor(input, season, group, RANK_WINDOW_SIZE.l10).get(`${date}|${team}`)),
    l15: windowPack(pointsRankBefore(nights, date, team, RANK_WINDOW_SIZE.l15, 15, RANK_WINDOW_SIZE.l15), tonightRanks(input, season, date, team, RANK_WINDOW_SIZE.l15), defenseFor(input, season, group, RANK_WINDOW_SIZE.l15).get(`${date}|${team}`)),
  };
}

const ZONE_TOKENS: Record<ShotZone, readonly string[]> = {
  paint: ["restricted_area", "in_the_paint_(non-ra)"],
  ra: ["restricted_area"],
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

function zoneSplits(rows: readonly SavedShotZone[], ranks: Partial<Record<(typeof ZONES)[number], number>>): ShotZoneSplit[] {
  const attempts = rows.reduce((sum, row) => sum + row.fga, 0);
  if (attempts === 0) return [];
  const splits = ZONES.flatMap((zone) => {
    const mine = rows.filter((row) => row.zone === zone || (zone === "paint" && row.zone === "ra"));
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

/** Players the lineup left out, with their featured prop and averages. */
function postedBench(game: Game, input: RealResearchInput, rosters: GameRosters) {
  return extraBench(game, input, rosters, ({ vendorId, slug, position, props: mine }) => {
    const log = playerLog(vendorId, input, seasonOfDate(game.date), defenseGroup(position)).filter((item) => item.date <= game.date);
    const featured = propsFor(game, vendorId, slug, mine).find((prop) => prop.isFeatured) ?? null;
    const hits = featured ? computeHitRate(statValues(log, featured.stat), featured.line) : null;
    return { log, featuredProp: featured, featuredHits: hits && hits.total > 0 ? hits : null };
  });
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
