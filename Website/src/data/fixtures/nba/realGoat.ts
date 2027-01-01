/**
 * Rows saved from one BallDontLie GOAT pull. The website reads these files
 * and does not call the vendor. A missing minute is null, never zero.
 * The abbreviation list is copied from teams.ts so this file can run under
 * Node, which does not resolve the website's extensionless imports.
 */

export interface SavedGameId {
  vendorId: number;
  date: string;
  away: string;
  home: string;
  season: number;
  state: "scheduled" | "in_progress" | "final" | "postponed" | "other";
}

/** Points, rebounds and assists in one quarter. */
export type SavedQuarter = [pts: number, reb: number, ast: number];

export interface SavedPlayerGame {
  season: number;
  date: string;
  away: string;
  home: string;
  team: string;
  playerId: number;
  name: string;
  position: string;
  /** Minutes played. Null when the feed did not give a time. Zero is a row the averages leave out. */
  min: number | null;
  pts: number;
  reb: number;
  ast: number;
  /** Null when the box score did not include the column. A made zero is 0. */
  fgm: number | null;
  fga: number | null;
  fg3m: number | null;
  fg3a: number | null;
  ftm: number | null;
  fta: number | null;
  tov: number | null;
  pf: number | null;
  /** The fields below are absent until `nbaStatFill` has read them. */
  stl?: number;
  blk?: number;
  /** Null when he sat out the quarter. */
  q1?: SavedQuarter | null;
  q2?: SavedQuarter | null;
}

export interface SavedLineupPlayer {
  playerId: number;
  name: string;
  position: string;
  starter: boolean;
}

export interface SavedLineup {
  date: string;
  away: string;
  home: string;
  source: "actual" | "projected";
  lineupStatus: "confirmed" | "projected";
  awayPlayers: SavedLineupPlayer[];
  homePlayers: SavedLineupPlayer[];
}

export interface SavedInjury {
  playerId: number;
  name: string;
  team: string;
  position: string;
  status: "OUT" | "DOUBTFUL" | "QUESTIONABLE" | "PROBABLE";
  description: string;
}

export interface SavedInjuryReport {
  savedAt: string | null;
  entries: SavedInjury[];
}

export interface GoatGaps {
  boxDates: string[];
  lineupIds: number[];
}

export interface GoatSnapshot {
  ids: SavedGameId[];
  playerGames: SavedPlayerGame[];
  lineups: SavedLineup[];
  injuries: SavedInjuryReport;
  gaps: GoatGaps;
}

export type GoatKind = "games" | "box" | "lineups" | "projected" | "injuries" | "averages" | "advanced" | "odds" | "props" | "shots" | "tracking";

export interface GoatPage {
  key: string;
  kind: GoatKind;
  body: unknown;
}

const ALIASES: Record<string, string> = {
  BRK: "BKN",
  CHO: "CHA",
  PHO: "PHX",
  GS: "GSW",
  NO: "NOP",
  NY: "NYK",
  SA: "SAS",
  UTAH: "UTA",
  WSH: "WAS",
};

const KNOWN = new Set([
  "ATL", "BOS", "BKN", "CHA", "CHI", "CLE", "DAL", "DEN", "DET", "GSW",
  "HOU", "IND", "LAC", "LAL", "MEM", "MIA", "MIL", "MIN", "NOP", "NYK",
  "OKC", "ORL", "PHI", "PHX", "POR", "SAC", "SAS", "TOR", "UTA", "WAS",
]);

/** An abbreviation the site already uses, including the feed's older codes. */
export function nbaAbbr(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const upper = value.trim().toUpperCase();
  const abbr = ALIASES[upper] ?? upper;
  return KNOWN.has(abbr) ? abbr : null;
}

/** Minutes from a box-score string. Blank or unreadable is null. "0:00" is zero. */
export function playedMinutes(value: unknown): number | null {
  if (typeof value !== "string") return null;
  const text = value.trim();
  if (!text) return null;
  const clock = /^(\d+):(\d{2})$/.exec(text);
  if (clock) {
    const seconds = Number(clock[2]);
    if (seconds >= 60) return null;
    return Math.round((Number(clock[1]) + seconds / 60) * 100) / 100;
  }
  if (!/^\d+(\.\d+)?$/.test(text)) return null;
  return Math.round(Number(text) * 100) / 100;
}

/** A player who played. Zero minutes, and a missing time, stay out of the averages. */
export function played(min: number | null): boolean {
  return min !== null && min > 0;
}

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function list(body: unknown): unknown[] {
  const data = record(body)?.data;
  return Array.isArray(data) ? data : [];
}

function integer(value: unknown): number | null {
  return typeof value === "number" && Number.isInteger(value) ? value : null;
}

function finite(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function dateOf(value: unknown): string | null {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
}

/** The cursor for the next page. Absent, null, and zero all mean this page is the last. */
export function nextCursor(body: unknown): number | null {
  const cursor = record(record(body)?.meta)?.next_cursor;
  return typeof cursor === "number" && Number.isFinite(cursor) && cursor > 0 ? cursor : null;
}

function abbrFrom(node: unknown): string | null {
  const team = record(node);
  if (!team) return null;
  return nbaAbbr(team.abbreviation) ?? nbaAbbr(record(team.team)?.abbreviation);
}

function teamRecord(node: unknown): { id: number; abbr: string } | null {
  const team = record(node);
  const source = record(team?.team) ?? team;
  if (!source) return null;
  const id = integer(source.id);
  const abbr = nbaAbbr(source.abbreviation);
  return id !== null && abbr ? { id, abbr } : null;
}

interface Person {
  id: number;
  name: string;
  position: string;
  teamId: number | null;
  teamAbbr: string | null;
}

function person(node: unknown): Person | null {
  const player = record(node);
  if (!player) return null;
  const id = integer(player.id);
  const first = typeof player.first_name === "string" ? player.first_name.trim() : "";
  const last = typeof player.last_name === "string" ? player.last_name.trim() : "";
  if (id === null || (!first && !last)) return null;
  return {
    id,
    name: [first, last].filter(Boolean).join(" "),
    position: typeof player.position === "string" ? player.position.trim() : "",
    teamId: integer(player.team_id),
    teamAbbr: abbrFrom(player.team),
  };
}

function gameState(game: Record<string, unknown>): SavedGameId["state"] {
  const normalized = game.status_state;
  if (normalized === "final" || normalized === "scheduled" || normalized === "in_progress" || normalized === "postponed") return normalized;
  if (typeof game.status !== "string") return "other";
  const text = game.status.toLowerCase();
  if (text.includes("final")) return "final";
  if (text.includes("postpon")) return "postponed";
  if (text.includes("progress") || text.includes("quarter") || text.includes("half")) return "in_progress";
  return "other";
}

function parseGames(body: unknown): { games: SavedGameId[]; teams: Map<number, string> } {
  const games: SavedGameId[] = [];
  const teams = new Map<number, string>();
  for (const item of list(body)) {
    const game = record(item);
    if (!game) continue;
    const vendorId = integer(game.id);
    const date = dateOf(game.date);
    const away = abbrFrom(game.visitor_team);
    const home = abbrFrom(game.home_team);
    const season = integer(game.season);
    if (vendorId === null || !date || !away || !home || season === null) continue;
    games.push({ vendorId, date, away, home, season, state: gameState(game) });
    for (const side of [game.visitor_team, game.home_team]) {
      const team = teamRecord(side);
      if (team) teams.set(team.id, team.abbr);
    }
  }
  return { games, teams };
}

function parseBox(body: unknown): SavedPlayerGame[] {
  const rows: SavedPlayerGame[] = [];
  for (const item of list(body)) {
    const box = record(item);
    if (!box) continue;
    const state = gameState(box);
    if (state === "scheduled" || state === "postponed") continue;
    const date = dateOf(box.date);
    const season = integer(box.season);
    const home = abbrFrom(record(box.home_team)?.team ?? box.home_team);
    const away = abbrFrom(record(box.visitor_team)?.team ?? box.visitor_team);
    if (!date || season === null || !home || !away) continue;
    pushSide(rows, box.home_team, { season, date, away, home, team: home });
    pushSide(rows, box.visitor_team, { season, date, away, home, team: away });
  }
  return rows;
}

function pushSide(rows: SavedPlayerGame[], side: unknown, game: { season: number; date: string; away: string; home: string; team: string }): void {
  const players = record(side)?.players;
  if (!Array.isArray(players)) return;
  for (const item of players) {
    const row = record(item);
    const who = person(row?.player);
    const pts = finite(row?.pts);
    const reb = finite(row?.reb);
    const ast = finite(row?.ast);
    if (!row || !who || pts === null || reb === null || ast === null) continue;
    rows.push({
      ...game,
      playerId: who.id,
      name: who.name,
      position: who.position,
      min: playedMinutes(row.min),
      pts,
      reb,
      ast,
      fgm: finite(row.fgm),
      fga: finite(row.fga),
      fg3m: finite(row.fg3m),
      fg3a: finite(row.fg3a),
      ftm: finite(row.ftm),
      fta: finite(row.fta),
      tov: finite(row.turnover),
      pf: finite(row.pf),
      ...(finite(row.stl) !== null && finite(row.blk) !== null ? { stl: row.stl as number, blk: row.blk as number } : {}),
    });
  }
}

interface ActualPlayer {
  gameId: number;
  teamAbbr: string | null;
  teamId: number | null;
  player: SavedLineupPlayer;
}

function parseActual(body: unknown): ActualPlayer[] {
  const rows: ActualPlayer[] = [];
  for (const item of list(body)) {
    const row = record(item);
    const who = person(row?.player);
    const gameId = integer(row?.game_id);
    if (!row || !who || gameId === null || typeof row.starter !== "boolean") continue;
    const position = typeof row.position === "string" && row.position.trim() ? row.position.trim() : who.position;
    const posted = teamRecord(row.team);
    rows.push({
      gameId,
      teamAbbr: posted?.abbr ?? who.teamAbbr,
      teamId: posted?.id ?? who.teamId,
      player: { playerId: who.id, name: who.name, position, starter: row.starter },
    });
  }
  return rows;
}

interface Projection {
  gameId: number;
  teamId: number;
  status: "expected" | "confirmed";
  players: SavedLineupPlayer[];
}

function parseProjected(body: unknown): Projection[] {
  const rows: Projection[] = [];
  for (const item of list(body)) {
    const row = record(item);
    const gameId = integer(row?.game_id);
    const teamId = integer(row?.team_id);
    const status = row?.status === "confirmed" || row?.status === "expected" ? row.status : null;
    const lineup = Array.isArray(row?.lineup) ? row.lineup : null;
    if (!row || gameId === null || teamId === null || !status || !lineup || lineup.length !== 5) continue;
    const players: SavedLineupPlayer[] = [];
    for (const slot of lineup) {
      const entry = record(slot);
      const who = person(entry?.player);
      const position = typeof entry?.position === "string" ? entry.position.trim() : "";
      if (!who || !position) break;
      players.push({ playerId: who.id, name: who.name, position, starter: true });
    }
    if (players.length === 5) rows.push({ gameId, teamId, status, players });
  }
  return rows;
}

interface ParsedInjury {
  playerId: number;
  name: string;
  teamAbbr: string | null;
  teamId: number | null;
  position: string;
  status: SavedInjury["status"];
  description: string;
}

function injuryStatus(value: unknown): SavedInjury["status"] | null {
  if (typeof value !== "string") return null;
  const key = value.trim().toUpperCase().replace(/[\s-]+/g, "_");
  if (key === "OUT" || key === "DOUBTFUL" || key === "QUESTIONABLE" || key === "PROBABLE") return key;
  return null;
}

function parseInjuries(body: unknown): ParsedInjury[] {
  const rows: ParsedInjury[] = [];
  for (const item of list(body)) {
    const row = record(item);
    const who = person(row?.player);
    const status = injuryStatus(row?.status);
    if (!row || !who || !status) continue;
    const description = typeof row.description === "string" ? row.description.trim() : "";
    rows.push({
      playerId: who.id,
      name: who.name,
      teamAbbr: who.teamAbbr,
      teamId: who.teamId,
      position: who.position,
      status,
      description: description || "No detail listed",
    });
  }
  return rows;
}

/** One game the schedule can show. A final without a score is not one of these. */
export interface SavedScheduleGame {
  date: string;
  startsAt: string;
  status: "final" | "live" | "scheduled" | "postponed";
  away: string;
  home: string;
  awayScore: number | null;
  homeScore: number | null;
  season: number;
  /** True for a playoff game. Absent on a row saved before the flag was kept. */
  postseason?: boolean;
  /** Live period. Absent unless the game is in progress and the feed named one. */
  period?: number;
  /** Live clock, such as "6:37" or "53.4". Absent when the feed left it blank. */
  clock?: string;
  /** Live status text, such as "4th Qtr" or "Halftime". */
  gameStatus?: string;
}

/**
 * Schedule rows for one season, from the saved games pages.
 * Tip time and score come from the page. A final with no score is left out.
 * A game that has not started keeps a null score. A game in progress is live,
 * and a later page for the same matchup replaces an earlier one.
 */
export function scheduleGames(pages: readonly GoatPage[], season: number): SavedScheduleGame[] {
  const games = new Map<string, SavedScheduleGame>();
  for (const page of pages) {
    if (page.kind !== "games") continue;
    for (const item of list(page.body)) {
      const game = record(item);
      if (!game || integer(game.season) !== season) continue;
      const date = dateOf(game.date);
      const away = abbrFrom(game.visitor_team);
      const home = abbrFrom(game.home_team);
      const tip = typeof game.datetime === "string" && game.datetime.includes("T") ? game.datetime : null;
      const statusText = typeof game.status === "string" && game.status.includes("T") ? game.status : null;
      const startsAt = tip ?? statusText;
      const state = gameState(game);
      if (!date || !away || !home || !startsAt) continue;
      if (state !== "final" && state !== "scheduled" && state !== "postponed" && state !== "in_progress") continue;
      const awayScore = finite(game.visitor_team_score);
      const homeScore = finite(game.home_team_score);
      if (state === "final" && (awayScore === null || homeScore === null)) continue;
      const live = state === "in_progress";
      const period = integer(game.period);
      const clock = typeof game.time === "string" ? game.time.trim() : "";
      const gameStatus = typeof game.status === "string" && !game.status.includes("T") ? game.status.trim() : "";
      games.set(`${date}|${away}|${home}`, {
        date,
        startsAt,
        status: live ? "live" : state,
        away,
        home,
        awayScore: state === "final" || live ? awayScore : null,
        homeScore: state === "final" || live ? homeScore : null,
        season,
        ...(typeof game.postseason === "boolean" ? { postseason: game.postseason } : {}),
        ...(live && period !== null && period > 0 ? { period } : {}),
        ...(live && clock && clock !== "Final" ? { clock } : {}),
        ...(live && gameStatus ? { gameStatus } : {}),
      });
    }
  }
  return [...games.values()].sort(
    (a, b) => a.date.localeCompare(b.date) || a.startsAt.localeCompare(b.startsAt) || a.away.localeCompare(b.away) || a.home.localeCompare(b.home),
  );
}

/** Dates whose games have started, in calendar order. */
export function boxDates(ids: readonly SavedGameId[]): string[] {
  return [...new Set(ids.filter((game) => game.state === "final" || game.state === "in_progress").map((game) => game.date))].sort();
}

/** Vendor ids of one season's games that have started. Lineups exist only after tip. */
export function startedVendorIds(ids: readonly SavedGameId[], season: number): number[] {
  return ids.filter((game) => game.season === season && (game.state === "final" || game.state === "in_progress")).map((game) => game.vendorId);
}

/** Dates in one season whose games are still scheduled, in calendar order. */
export function scheduledDates(ids: readonly SavedGameId[], season: number): string[] {
  return [...new Set(ids.filter((game) => game.season === season && game.state === "scheduled").map((game) => game.date))].sort();
}

/** Team ids that appear on the saved games pages. */
export function vendorTeamIds(pages: readonly GoatPage[]): number[] {
  const ids = new Set<number>();
  for (const page of pages) {
    if (page.kind !== "games") continue;
    for (const [id] of parseGames(page.body).teams) ids.add(id);
  }
  return [...ids].sort((a, b) => a - b);
}

export function chunk<T>(items: readonly T[], size: number): T[][] {
  const groups: T[][] = [];
  for (let index = 0; index < items.length; index += size) groups.push(items.slice(index, index + size));
  return groups;
}

function gameKey(date: string, away: string, home: string): string {
  return `${date}|${away}|${home}`;
}

/**
 * Pages already on disk become the four files the site keeps.
 * An actual lineup wins over a projection. A page that was not fetched yet
 * does not mark every missing game as a gap.
 */
export function reduceGoat(pages: readonly GoatPage[], injuriesSavedAt: string | null): GoatSnapshot {
  const byId = new Map<number, SavedGameId>();
  const teams = new Map<number, string>();
  const playerGames: SavedPlayerGame[] = [];
  const seenRows = new Set<string>();
  const actual = new Map<number, ActualPlayer[]>();
  const replacedLineups = new Set<number>();
  const projected = new Map<number, Projection[]>();
  const injuryRows: ParsedInjury[] = [];
  let sawBox = false;
  let sawLineups = false;

  for (const page of pages) {
    if (page.kind === "games") {
      const parsed = parseGames(page.body);
      for (const game of parsed.games) byId.set(game.vendorId, game);
      for (const [id, abbr] of parsed.teams) teams.set(id, abbr);
    } else if (page.kind === "box") {
      sawBox = true;
      for (const row of parseBox(page.body)) {
        const key = `${gameKey(row.date, row.away, row.home)}|${row.playerId}`;
        if (seenRows.has(key)) continue;
        seenRows.add(key);
        playerGames.push(row);
      }
    } else if (page.kind === "lineups") {
      sawLineups = true;
      const refresh = page.key.includes(":refresh:");
      for (const row of parseActual(page.body)) {
        if (refresh && !replacedLineups.has(row.gameId)) {
          replacedLineups.add(row.gameId);
          actual.set(row.gameId, []);
        }
        const listForGame = actual.get(row.gameId) ?? [];
        if (listForGame.some((entry) => entry.player.playerId === row.player.playerId)) continue;
        listForGame.push(row);
        actual.set(row.gameId, listForGame);
      }
    } else if (page.kind === "projected") {
      for (const row of parseProjected(page.body)) {
        const listForGame = projected.get(row.gameId) ?? [];
        if (listForGame.some((entry) => entry.teamId === row.teamId)) continue;
        listForGame.push(row);
        projected.set(row.gameId, listForGame);
      }
    } else if (page.kind === "injuries") {
      injuryRows.push(...parseInjuries(page.body));
    }
  }

  const ids = [...byId.values()];
  const byVendor = new Map(ids.map((game) => [game.vendorId, game]));
  const lineups: SavedLineup[] = [];
  const covered = new Set<string>();
  for (const [vendorId, game] of byVendor) {
    const key = gameKey(game.date, game.away, game.home);
    const posted = lineupFromActual(game, actual.get(vendorId) ?? [], teams);
    const lineup = posted ?? lineupFromProjected(game, projected.get(vendorId) ?? [], teams);
    if (!lineup) continue;
    lineups.push(lineup);
    covered.add(key);
  }

  const played = new Set(playerGames.map((row) => gameKey(row.date, row.away, row.home)));
  const boxGaps = sawBox
    ? [...new Set(ids.filter((game) => (game.state === "final" || game.state === "in_progress") && !played.has(gameKey(game.date, game.away, game.home))).map((game) => game.date))].sort()
    : [];
  const lineupGaps = sawLineups
    ? ids.filter((game) => game.season === 2026 && (game.state === "final" || game.state === "in_progress") && !actual.has(game.vendorId)).map((game) => game.vendorId)
    : [];

  const injuries = new Map<number, SavedInjury>();
  for (const row of injuryRows) {
    const team = row.teamAbbr ?? (row.teamId !== null ? teams.get(row.teamId) : undefined);
    if (!team || injuries.has(row.playerId)) continue;
    injuries.set(row.playerId, { playerId: row.playerId, name: row.name, team, position: row.position, status: row.status, description: row.description });
  }

  ids.sort((a, b) => a.date.localeCompare(b.date) || a.away.localeCompare(b.away) || a.home.localeCompare(b.home));
  playerGames.sort((a, b) => a.season - b.season || a.date.localeCompare(b.date) || a.away.localeCompare(b.away) || a.home.localeCompare(b.home) || a.playerId - b.playerId);
  lineups.sort((a, b) => a.date.localeCompare(b.date) || a.away.localeCompare(b.away) || a.home.localeCompare(b.home));
  const entries = [...injuries.values()].sort((a, b) => a.team.localeCompare(b.team) || a.name.localeCompare(b.name));

  return {
    ids,
    playerGames,
    lineups,
    injuries: { savedAt: injuryRows.length > 0 || injuriesSavedAt ? injuriesSavedAt : null, entries },
    gaps: { boxDates: boxGaps, lineupIds: lineupGaps },
  };
}

function sideOf(abbr: string | null, teamId: number | null, game: SavedGameId, teams: ReadonlyMap<number, string>): "away" | "home" | null {
  const resolved = abbr ?? (teamId !== null ? teams.get(teamId) : undefined);
  if (resolved === game.away) return "away";
  if (resolved === game.home) return "home";
  return null;
}

function lineupFromActual(game: SavedGameId, rows: readonly ActualPlayer[], teams: ReadonlyMap<number, string>): SavedLineup | null {
  if (rows.length === 0) return null;
  const awayPlayers: SavedLineupPlayer[] = [];
  const homePlayers: SavedLineupPlayer[] = [];
  for (const row of rows) {
    const side = sideOf(row.teamAbbr, row.teamId, game, teams);
    if (side === "away") awayPlayers.push(row.player);
    if (side === "home") homePlayers.push(row.player);
  }
  if (awayPlayers.length === 0 && homePlayers.length === 0) return null;
  return { date: game.date, away: game.away, home: game.home, source: "actual", lineupStatus: "confirmed", awayPlayers, homePlayers };
}

function lineupFromProjected(game: SavedGameId, rows: readonly Projection[], teams: ReadonlyMap<number, string>): SavedLineup | null {
  if (rows.length === 0) return null;
  const awayPlayers: SavedLineupPlayer[] = [];
  const homePlayers: SavedLineupPlayer[] = [];
  let expected = false;
  for (const row of rows) {
    const side = sideOf(null, row.teamId, game, teams);
    if (!side) continue;
    if (row.status === "expected") expected = true;
    (side === "away" ? awayPlayers : homePlayers).push(...row.players);
  }
  if (awayPlayers.length === 0 && homePlayers.length === 0) return null;
  return {
    date: game.date,
    away: game.away,
    home: game.home,
    source: "projected",
    lineupStatus: expected ? "projected" : "confirmed",
    awayPlayers,
    homePlayers,
  };
}
