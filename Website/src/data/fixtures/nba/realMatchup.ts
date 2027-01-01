import type { Game, GameRoster, InjuryReportEntry, Position, PositionGroup, RealMatchupSource, RotationPlayer, StatAverages, Team } from "../../types";
import { absenceAverages } from "@/lib/research/availability";
import { teammateWithout } from "@/lib/research/teammateWithout";
import { averageLine, matchupSamples, type SampleGame } from "@/lib/research/matchupSamples";
import { DEFAULT_SEASON, PRIOR_SEASON, seasonOfDate } from "@/lib/season";
import { headshotFor } from "./headshots";
import type { SavedInjuryReport, SavedLineup, SavedLineupPlayer, SavedPlayerGame } from "./realGoat";
import type { SavedRosterPlayer } from "./realRosters";
import { played } from "./realGoat";

const SLOTS = ["PG", "SG", "SF", "PF", "C"] as const;

export interface GoatIndex {
  lineups: ReadonlyMap<string, SavedLineup>;
  logs: ReadonlyMap<number, readonly SavedPlayerGame[]>;
  injuries: ReadonlyMap<string, SavedInjuryReport["entries"][number][]>;
  slugs: ReadonlyMap<number, string>;
  injuriesSaved: boolean;
  rosters: ReadonlyMap<string, readonly SavedRosterPlayer[]>;
}

/** One index for the whole schedule, so each game does not scan the files again. */
export function indexGoat(lineups: readonly SavedLineup[], playerGames: readonly SavedPlayerGame[], injuries: SavedInjuryReport, rosters: readonly SavedRosterPlayer[] = []): GoatIndex {
  const byLineup = new Map<string, SavedLineup>();
  for (const lineup of lineups) byLineup.set(`${lineup.date}|${lineup.away}|${lineup.home}`, lineup);
  const logs = new Map<number, SavedPlayerGame[]>();
  for (const row of playerGames) {
    const list = logs.get(row.playerId);
    if (list) list.push(row);
    else logs.set(row.playerId, [row]);
  }
  for (const list of logs.values()) list.sort((a, b) => a.date.localeCompare(b.date) || a.home.localeCompare(b.home));
  const byTeam = new Map<string, SavedInjuryReport["entries"][number][]>();
  for (const entry of injuries.entries) {
    const list = byTeam.get(entry.team);
    if (list) list.push(entry);
    else byTeam.set(entry.team, [entry]);
  }
  const byRoster = new Map<string, SavedRosterPlayer[]>();
  for (const row of rosters) {
    const list = byRoster.get(row.team);
    if (list) list.push(row);
    else byRoster.set(row.team, [row]);
  }
  return { lineups: byLineup, logs, injuries: byTeam, slugs: slugsFor(playerGames, lineups, injuries, rosters), injuriesSaved: injuries.savedAt !== null, rosters: byRoster };
}

/**
 * The lineup and the six samples for one game.
 * A final keeps no injury list: the saved report is the current one, not that night's.
 * A player with no minutes is left out of the averages. Zero points in a game he played stays.
 */
export function buildRealMatchupSource(game: Game, index: GoatIndex): RealMatchupSource {
  const lineup = index.lineups.get(`${game.date}|${game.away.team.abbr}|${game.home.team.abbr}`);
  const report = game.status === "scheduled" && index.injuriesSaved;
  return {
    rosters: {
      gameId: game.id,
      lineupStatus: lineup?.lineupStatus ?? "projected",
      away: roster(game.away.team, lineup?.awayPlayers ?? [], index, game.home.team.abbr, report, seasonOfDate(game.date)),
      home: roster(game.home.team, lineup?.homePlayers ?? [], index, game.away.team.abbr, report, seasonOfDate(game.date)),
    },
    injuriesSaved: index.injuriesSaved,
    lineupSource: lineup?.source ?? null,
  };
}

function roster(team: Team, players: readonly SavedLineupPlayer[], index: GoatIndex, opponent: string, report: boolean, season: number): GameRoster {
  const placed = placeStarters(players);
  const starters = placed ? placed.map((player, depth) => rotation(player, team, "starter", depth, slotPosition(depth), index, opponent, season)) : [];
  const starterIds = new Set(starters.map((entry) => entry.player.id));
  const bench = players
    .filter((player) => !starterIds.has(index.slugs.get(player.playerId) ?? ""))
    .map((player, depth) => rotation(player, team, "bench", depth + 5, broadPosition(player.position), index, opponent, season));
  const injuries = report ? (index.injuries.get(team.abbr) ?? []).map((entry) => injuryEntry(entry, team, index, season)) : [];
  return { team, starters, bench, injuries };
}

function rotation(
  row: SavedLineupPlayer,
  team: Team,
  role: "starter" | "bench",
  depthOrder: number,
  position: Position,
  index: GoatIndex,
  opponent: string,
  season: number,
): RotationPlayer {
  const logs = index.logs.get(row.playerId) ?? [];
  const current = sampleGames(logs, season);
  const prior = season === DEFAULT_SEASON ? sampleGames(logs, PRIOR_SEASON) : [];
  const samples = matchupSamples(current, prior, opponent);
  return {
    player: {
      id: index.slugs.get(row.playerId) ?? `player-${row.playerId}`,
      leagueId: "nba",
      teamId: team.id,
      name: row.name,
      position,
      matchupPosition: matchupSlot(position),
      positionGroup: groupOf(position),
      role,
      depthOrder,
      headshotKey: headshotFor(row.playerId, row.name),
    },
    averages: { l3: mean(current.slice(-3)), l5: mean(current.slice(-5)), season: mean(current) },
    samples,
    featuredProp: null,
    featuredHits: null,
  };
}

function sampleGames(rows: readonly SavedPlayerGame[], season: number): SampleGame[] {
  const games: SampleGame[] = [];
  for (const row of rows) {
    if (row.season !== season || !played(row.min)) continue;
    const opponentAbbr = row.team === row.away ? row.home : row.team === row.home ? row.away : null;
    if (!opponentAbbr) continue;
    games.push({ opponentAbbr, pts: row.pts, reb: row.reb, ast: row.ast });
  }
  return games;
}

function mean(games: readonly SampleGame[]): StatAverages {
  return averageLine(games).averages ?? { pts: 0, reb: 0, ast: 0 };
}

/** Five slots in PG to C order, or null when five starters cannot be placed. */
function placeStarters(players: readonly SavedLineupPlayer[]): SavedLineupPlayer[] | null {
  const slots: (SavedLineupPlayer | null)[] = [null, null, null, null, null];
  const rest: SavedLineupPlayer[] = [];
  for (const player of players) {
    if (!player.starter) continue;
    const direct = SLOTS.indexOf(player.position.trim().toUpperCase() as (typeof SLOTS)[number]);
    if (direct >= 0 && !slots[direct]) slots[direct] = player;
    else rest.push(player);
  }
  for (const player of rest) {
    const open = preferredSlots(player.position).find((index) => !slots[index]);
    const fallback = open ?? slots.findIndex((slot) => !slot);
    if (fallback < 0) continue;
    slots[fallback] = player;
  }
  if (slots.some((slot) => !slot)) return null;
  return slots.filter((slot): slot is SavedLineupPlayer => slot !== null);
}

function preferredSlots(position: string): number[] {
  const key = position.trim().toUpperCase();
  if (key === "G" || key === "GUARD") return [0, 1];
  if (key === "F" || key === "FORWARD") return [2, 3];
  if (key === "C" || key === "CENTER") return [4];
  return [];
}

function slotPosition(index: number): Position {
  return SLOTS[index] ?? "G";
}

function broadPosition(position: string): Position {
  const key = position.trim().toUpperCase();
  if (key === "PG" || key === "SG" || key === "SF" || key === "PF" || key === "C" || key === "G" || key === "F") return key;
  if (key === "GUARD") return "G";
  if (key === "FORWARD") return "F";
  if (key === "CENTER") return "C";
  return "G";
}

function matchupSlot(position: Position): (typeof SLOTS)[number] {
  if (position === "PG" || position === "SG" || position === "SF" || position === "PF" || position === "C") return position;
  if (position === "F") return "SF";
  return "SG";
}

function groupOf(position: Position): PositionGroup {
  if (position === "PG" || position === "SG" || position === "G") return "guards";
  if (position === "C") return "bigs";
  return "wings";
}

/** One club's season from the box scores: the dates it played, and each player's games he logged minutes in. */
export interface TeamSeasonRows {
  dates: string[];
  players: Map<number, { name: string; games: { date: string; pts: number }[] }>;
}

const teamSeasonsByIndex = new WeakMap<GoatIndex, Map<string, TeamSeasonRows>>();

/** Built once per index for every club and season, so each report row does not scan the box scores again. */
export function teamSeasonRows(index: GoatIndex, teamAbbr: string, season: number): TeamSeasonRows {
  let seasons = teamSeasonsByIndex.get(index);
  if (!seasons) {
    seasons = new Map();
    for (const [vendorId, rows] of index.logs) {
      for (const row of rows) {
        const key = `${row.season}|${row.team}`;
        let club = seasons.get(key);
        if (!club) {
          club = { dates: [], players: new Map() };
          seasons.set(key, club);
        }
        if (!club.dates.includes(row.date)) club.dates.push(row.date);
        if (!played(row.min)) continue;
        const player = club.players.get(vendorId) ?? { name: row.name, games: [] };
        player.games.push({ date: row.date, pts: row.pts });
        club.players.set(vendorId, player);
      }
    }
    teamSeasonsByIndex.set(index, seasons);
  }
  return seasons.get(`${season}|${teamAbbr}`) ?? { dates: [], players: new Map() };
}

/**
 * One row of the saved report: his minutes and points per game, and how the
 * club's leading scorer has done in the games he missed this season.
 */
export function injuryEntry(entry: SavedInjuryReport["entries"][number], team: Team, index: GoatIndex, season: number): InjuryReportEntry {
  const logs = index.logs.get(entry.playerId) ?? [];
  const averages = absenceAverages(logs, season);
  const club = teamSeasonRows(index, team.abbr, season);
  const teammates = [...club.players].flatMap(([vendorId, player]) =>
    vendorId === entry.playerId ? [] : [{ id: index.slugs.get(vendorId) ?? `player-${vendorId}`, name: player.name, games: player.games }],
  );
  const elsewhere = logs.filter((row) => row.season === season && row.team !== team.abbr).map((row) => row.date);
  return {
    id: `inj-${entry.playerId}`,
    teamId: team.id,
    playerId: index.slugs.get(entry.playerId) ?? null,
    playerName: entry.name,
    position: broadPosition(entry.position),
    status: entry.status,
    injury: entry.description,
    impactNote: null,
    headshotKey: headshotFor(entry.playerId, entry.name),
    minutes: averages?.minutes ?? null,
    points: averages?.points ?? null,
    averagesSeason: averages?.season ?? null,
    withoutHim: teammateWithout({
      teamDates: club.dates,
      hisPlayedDates: club.players.get(entry.playerId)?.games.map((game) => game.date) ?? [],
      teammates,
      since: elsewhere.length > 0 ? elsewhere.reduce((last, date) => (date > last ? date : last)) : null,
    }),
  };
}

function slugsFor(playerGames: readonly SavedPlayerGame[], lineups: readonly SavedLineup[], injuries: SavedInjuryReport, rosters: readonly SavedRosterPlayer[]): Map<number, string> {
  const names = new Map<number, string>();
  for (const row of playerGames) names.set(row.playerId, row.name);
  for (const lineup of lineups) {
    for (const player of [...lineup.awayPlayers, ...lineup.homePlayers]) names.set(player.playerId, player.name);
  }
  for (const entry of injuries.entries) names.set(entry.playerId, entry.name);
  for (const row of rosters) names.set(row.playerId, row.name);
  const groups = new Map<string, number[]>();
  for (const [id, name] of names) {
    const slug = slugify(name);
    const group = groups.get(slug);
    if (group) group.push(id);
    else groups.set(slug, [id]);
  }
  const slugs = new Map<number, string>();
  for (const [slug, ids] of groups) {
    const sorted = [...ids].sort((a, b) => a - b);
    for (const id of sorted) slugs.set(id, sorted.length === 1 ? slug : `${slug}-${id}`);
  }
  return slugs;
}

function slugify(name: string): string {
  const slug = name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return slug || "player";
}
