import type { Game, GameRosters, MatchupSample, Player, Position, RotationPlayer, SampleLine, StatAverages, Team } from "../../types";
import { absenceMinutes } from "@/lib/research/availability";
import { byMark, injuryMark, isMarked } from "@/lib/research/injuryMark";
import { MATCHUP_SAMPLES } from "@/lib/research/matchupSamples";
import { defenseGroup } from "@/lib/research/oppRanks";
import { isCoreStat } from "@/lib/research/stats";
import { seasonOfDate } from "@/lib/season";
import { headshotFor } from "./headshots";
import type { SavedInjury, SavedPlayerGame } from "./realGoat";
import type { SavedProp } from "./realGoatFeeds";
import type { GoatIndex } from "./realMatchup";

/** Who a game lists on Players beyond its lineup: players with a prop, then players the injury report marks, then the rest of the club. */

interface RosterInput {
  index: GoatIndex;
  props: readonly SavedProp[];
}

/** A player the lineup left out. */
export interface ExtraPlayer {
  vendorId: number;
  slug: string;
  name: string;
  position: string;
  team: Team;
  props: readonly SavedProp[];
}

const gameKey = (date: string, away: string, home: string) => `${date}|${away}|${home}`;

const propsByGame = new WeakMap<readonly SavedProp[], Map<string, SavedProp[]>>();

function gameProps(game: Game, props: readonly SavedProp[]): readonly SavedProp[] {
  let index = propsByGame.get(props);
  if (!index) {
    index = new Map();
    for (const prop of props) {
      const key = gameKey(prop.date, prop.away, prop.home);
      const list = index.get(key);
      if (list) list.push(prop);
      else index.set(key, [prop]);
    }
    propsByGame.set(props, index);
  }
  return index.get(gameKey(game.date, game.away.team.abbr, game.home.team.abbr)) ?? [];
}

/** The latest box score for this game's two teams on or before the tip. */
export function lastAppearance(rows: readonly SavedPlayerGame[], game: Game): SavedPlayerGame | null {
  const season = seasonOfDate(game.date);
  for (let index = rows.length - 1; index >= 0; index--) {
    const row = rows[index];
    if (!row || row.date > game.date || row.season !== season) continue;
    if (row.team === game.away.team.abbr || row.team === game.home.team.abbr) return row;
  }
  return null;
}

export function listedPosition(position: string): Position {
  const key = position.trim().toUpperCase();
  if (key === "PG" || key === "SG" || key === "SF" || key === "PF" || key === "C" || key === "G" || key === "F") return key;
  if (key.startsWith("G")) return "G";
  if (key.startsWith("C")) return "C";
  return "F";
}

/** A player with no seat in the lineup. The row shows his prop; the averages are his log. */
export function postedPlayer(id: string, name: string, position: string, team: Team, depthOrder: number, vendorId: number): Player {
  const listed = listedPosition(position);
  const matchupPosition = listed === "PG" || listed === "SG" || listed === "SF" || listed === "PF" || listed === "C" ? listed : listed === "F" ? "SF" : "SG";
  return {
    id,
    leagueId: "nba",
    teamId: team.id,
    name,
    position: listed,
    matchupPosition,
    positionGroup: defenseGroup(listed),
    role: "bench",
    depthOrder,
    headshotKey: headshotFor(vendorId, name),
  };
}

function byPlayer(props: readonly SavedProp[]): Map<number, SavedProp[]> {
  const grouped = new Map<number, SavedProp[]>();
  for (const prop of props) {
    const list = grouped.get(prop.playerId);
    if (list) list.push(prop);
    else grouped.set(prop.playerId, [prop]);
  }
  return grouped;
}

/** The report entries that mark a player in this game, with his club. */
function markedEntries(game: Game, index: GoatIndex): { entry: SavedInjury; team: Team; slug: string }[] {
  if (game.status !== "scheduled" || !index.injuriesSaved) return [];
  return [game.away.team, game.home.team].flatMap((team) =>
    (index.injuries.get(team.abbr) ?? []).flatMap((entry) => {
      const slug = index.slugs.get(entry.playerId);
      return slug && isMarked({ status: entry.status, injury: entry.description }, game) ? [{ entry, team, slug }] : [];
    }),
  );
}

/** The report entry that adds this player to the game. Null when a posted prop already lists him. */
export function addedEntry(game: Game, { index, props }: RosterInput, vendorId: number): { entry: SavedInjury; team: Team } | null {
  const found = markedEntries(game, index).find(({ entry }) => entry.playerId === vendorId);
  if (!found) return null;
  const posted = gameProps(game, props).some((prop) => prop.playerId === vendorId && isCoreStat(prop.stat));
  return posted && lastAppearance(index.logs.get(vendorId) ?? [], game) ? null : found;
}

/** The box this player has in this game, if the log saved one. */
function boxedIn(rows: readonly SavedPlayerGame[], game: Game): SavedPlayerGame | null {
  return rows.find((row) => row.date === game.date && row.away === game.away.team.abbr && row.home === game.home.team.abbr) ?? null;
}

/** The latest box on or before this game, for any club. */
function lastClubAppearance(rows: readonly SavedPlayerGame[], game: Game): SavedPlayerGame | null {
  const season = seasonOfDate(game.date);
  for (let index = rows.length - 1; index >= 0; index--) {
    const row = rows[index];
    if (!row || row.date > game.date || row.season !== season) continue;
    return row;
  }
  return null;
}

function clubOf(game: Game, abbr: string): Team | null {
  if (abbr === game.home.team.abbr) return game.home.team;
  if (abbr === game.away.team.abbr) return game.away.team;
  return null;
}

/**
 * The club Players puts this player on, when he is listed beyond the lineup and the report.
 * A scheduled game uses the saved active roster. A live or final uses the last appearance on or before that date, or a box in that game.
 */
export function listedClub(game: Game, index: GoatIndex, vendorId: number): { name: string; position: string; team: Team } | null {
  if (game.status === "scheduled") {
    for (const team of [game.away.team, game.home.team]) {
      const row = (index.rosters.get(team.abbr) ?? []).find((entry) => entry.playerId === vendorId);
      if (row) return { name: row.name, position: row.position, team };
    }
    return null;
  }
  const rows = index.logs.get(vendorId) ?? [];
  const prior = boxedIn(rows, game) ?? lastClubAppearance(rows, game);
  const team = prior ? clubOf(game, prior.team) : null;
  return prior && team ? { name: prior.name, position: prior.position, team } : null;
}

function addExtra(extra: ExtraPlayer[], listed: Set<string>, player: ExtraPlayer): void {
  if (listed.has(player.slug)) return;
  listed.add(player.slug);
  extra.push(player);
}

/** Players with a prop in this game whom the lineup left out, then marked players still missing in the order of `byMark`, then the rest of each club. */
export function extraPlayers(game: Game, { index, props }: RosterInput, seated: ReadonlySet<string>): ExtraPlayer[] {
  const posted = gameProps(game, props);
  const listed = new Set(seated);
  const extra: ExtraPlayer[] = [];
  for (const [vendorId, mine] of byPlayer(posted.filter((prop) => isCoreStat(prop.stat)))) {
    const slug = index.slugs.get(vendorId);
    const prior = lastAppearance(index.logs.get(vendorId) ?? [], game);
    if (!slug || !prior || listed.has(slug)) continue;
    listed.add(slug);
    const team = prior.team === game.home.team.abbr ? game.home.team : game.away.team;
    extra.push({ vendorId, slug, name: prior.name, position: prior.position, team, props: mine });
  }
  if (listed.size === 0) return extra;
  const season = seasonOfDate(game.date);
  const missing = markedEntries(game, index)
    .filter(({ slug }) => !listed.has(slug))
    .map((found) => ({ ...found, mark: injuryMark({ status: found.entry.status, injury: found.entry.description, minutes: absenceMinutes(index.logs.get(found.entry.playerId) ?? [], season) }, game) }))
    .sort((a, b) => byMark(a.mark, b.mark));
  for (const { entry, team, slug } of missing) {
    listed.add(slug);
    extra.push({ vendorId: entry.playerId, slug, name: entry.name, position: entry.position, team, props: posted.filter((prop) => prop.playerId === entry.playerId) });
  }
  if (game.status === "scheduled") {
    for (const team of [game.away.team, game.home.team]) {
      for (const row of index.rosters.get(team.abbr) ?? []) {
        const slug = index.slugs.get(row.playerId);
        if (!slug) continue;
        addExtra(extra, listed, { vendorId: row.playerId, slug, name: row.name, position: row.position, team, props: posted.filter((prop) => prop.playerId === row.playerId) });
      }
    }
    return extra;
  }
  for (const vendorId of index.logs.keys()) {
    const slug = index.slugs.get(vendorId);
    const found = listedClub(game, index, vendorId);
    if (!slug || !found) continue;
    addExtra(extra, listed, { vendorId, slug, name: found.name, position: found.position, team: found.team, props: posted.filter((prop) => prop.playerId === vendorId) });
  }
  return extra;
}

/** The players each game lists, without their props or logs. */
export function rosterIds(games: readonly Game[], input: RosterInput): string[][] {
  return games.map((game) => {
    const lineup = input.index.lineups.get(gameKey(game.date, game.away.team.abbr, game.home.team.abbr));
    const seated = new Set([...(lineup?.awayPlayers ?? []), ...(lineup?.homePlayers ?? [])].map((row) => input.index.slugs.get(row.playerId) ?? `player-${row.playerId}`));
    return [...seated, ...extraPlayers(game, input, seated).map((entry) => entry.slug)];
  });
}

const BLANK_LINE: SampleLine = { averages: null, games: 0 };
const BLANK_SAMPLES = Object.fromEntries(MATCHUP_SAMPLES.map((key) => [key, BLANK_LINE])) as Record<MatchupSample, SampleLine>;

function statLine(rows: readonly StatAverages[]): StatAverages {
  if (rows.length === 0) return { pts: 0, reb: 0, ast: 0 };
  const mean = (pick: (row: StatAverages) => number) => Math.round((rows.reduce((sum, row) => sum + pick(row), 0) / rows.length) * 10) / 10;
  return { pts: mean((row) => row.pts), reb: mean((row) => row.reb), ast: mean((row) => row.ast) };
}

type ExtraFigures = Pick<RotationPlayer, "featuredProp" | "featuredHits"> & { log: readonly StatAverages[] };

/** Each club's extra players, to follow its bench. */
export function extraBench(game: Game, input: RosterInput, rosters: GameRosters, figures: (extra: ExtraPlayer) => ExtraFigures): { away: RotationPlayer[]; home: RotationPlayer[] } {
  const seated = new Set([rosters.away, rosters.home].flatMap((side) => [...side.starters, ...side.bench]).map((entry) => entry.player.id));
  const away: RotationPlayer[] = [];
  const home: RotationPlayer[] = [];
  for (const extra of extraPlayers(game, input, seated)) {
    const side = extra.team.id === game.home.team.id ? home : away;
    const { log, featuredProp, featuredHits } = figures(extra);
    side.push({
      player: postedPlayer(extra.slug, extra.name, extra.position, extra.team, side.length + 5, extra.vendorId),
      averages: { l3: statLine(log.slice(-3)), l5: statLine(log.slice(-5)), season: statLine(log) },
      samples: BLANK_SAMPLES,
      featuredProp,
      featuredHits,
    });
  }
  return { away, home };
}
