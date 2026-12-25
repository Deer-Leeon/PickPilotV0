/**
 * Reducers for a BallDontLie NCAAB GOAT page. Public team ids stay ESPN ids,
 * because college logos are keyed that way. A missing minute, starter, or
 * line stays null.
 */

import type { BookId } from "../../types";
import { cbbSlateDate, type SavedCbbGame, type SavedCbbOdds, type SavedCbbPlayerGame, type SavedCbbPoll, type SavedCbbPollRank, type SavedCbbStanding, type SavedCbbTeam } from "./savedCbb";
import { isCbbFieldGoal } from "@/lib/research/studio/collegeTape";
import type { SavedPlay } from "../nba/realPlays";

export interface SavedCbbIdMap {
  vendorId: string;
  id: string;
}

/** One vendor map per saved game id. A later copy replaces an earlier one. */
export function uniqueSavedCbbIds(rows: readonly SavedCbbIdMap[]): SavedCbbIdMap[] {
  const mapped = new Map<string, SavedCbbIdMap>();
  for (const row of rows) mapped.set(row.id, row);
  return [...mapped.values()];
}

export interface GoatCbbTeam {
  vendorId: string;
  abbr: string;
  college: string;
  nickname: string;
  fullName: string;
  conferenceId: string | null;
}

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function whole(value: unknown): number | null {
  if (typeof value === "number" && Number.isInteger(value)) return value;
  if (typeof value === "string" && /^-?\d+$/.test(value.trim())) return Number(value.trim());
  return null;
}

function finite(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) return Number(value);
  return null;
}

function idOf(value: unknown): string | null {
  const asText = text(value);
  if (asText) return asText;
  const asInt = whole(value);
  return asInt === null ? null : String(asInt);
}

function counting(value: unknown): number | null {
  if (value === undefined || value === null || value === "" || value === "--" || value === "-") return null;
  return whole(value) ?? finite(value);
}

function minutesOf(value: unknown): number | null {
  const raw = text(value);
  if (!raw || raw === "--" || raw === "-") return null;
  if (/^\d+:\d+$/.test(raw)) {
    const [min, sec] = raw.split(":").map(Number);
    if (min === undefined || sec === undefined) return null;
    return min + sec / 60;
  }
  return finite(raw);
}

/** Cursor for the next NCAAB page, or null when this page is the last. */
export function nextCbbCursor(body: unknown): number | null {
  const cursor = record(record(body)?.meta)?.next_cursor;
  return typeof cursor === "number" && Number.isFinite(cursor) && cursor > 0 ? cursor : null;
}

function pageRows(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload;
  const data = record(payload)?.data;
  return Array.isArray(data) ? data : [];
}

/** One BallDontLie club. A row with no id is left out. */
export function goatCbbTeam(value: unknown): GoatCbbTeam | null {
  const row = record(value);
  if (!row) return null;
  const vendorId = idOf(row.id);
  const abbr = text(row.abbreviation);
  const college = text(row.college) ?? text(row.full_name);
  const nickname = text(row.name) ?? abbr;
  const fullName = text(row.full_name) ?? (college && nickname ? `${college} ${nickname}` : null);
  if (!vendorId || !abbr || !college || !nickname || !fullName) return null;
  return { vendorId, abbr: abbr.toUpperCase(), college, nickname, fullName, conferenceId: idOf(row.conference_id) };
}

export function goatCbbTeams(payload: unknown): GoatCbbTeam[] {
  return pageRows(payload).flatMap((row) => {
    const team = goatCbbTeam(row);
    return team ? [team] : [];
  });
}

function norm(value: string): string {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "");
}

function namesOf(team: SavedCbbTeam): string[] {
  return [team.city, team.fullName, `${team.city} ${team.nickname}`].map(norm).filter(Boolean);
}

function namesAgree(club: GoatCbbTeam, team: SavedCbbTeam): boolean {
  const goatNames = [club.college, club.fullName, `${club.college} ${club.nickname}`].map(norm).filter(Boolean);
  const espnNames = namesOf(team);
  return goatNames.some((name) => espnNames.includes(name) || espnNames.some((espn) => espn.includes(name) || name.includes(espn)));
}

function takeHit(hits: SavedCbbTeam[], used: ReadonlySet<string>): SavedCbbTeam | null {
  const open = hits.filter((team, index, all) => !used.has(team.id) && all.findIndex((row) => row.id === team.id) === index);
  return open.length === 1 ? open[0]! : null;
}

/**
 * Join BallDontLie clubs to ESPN clubs. A unique college or full name wins
 * first, so a lower-division club cannot take a D-I abbreviation. An
 * abbreviation then wins only when it names one unused ESPN club and the
 * names agree. A club that matches none, or more than one, stays unmapped.
 */
export function mapCbbTeams(goat: readonly GoatCbbTeam[], espn: readonly SavedCbbTeam[]): { teams: SavedCbbTeam[]; ids: SavedCbbIdMap[]; missed: string[] } {
  const byAbbr = new Map<string, SavedCbbTeam[]>();
  const byName = new Map<string, SavedCbbTeam[]>();
  for (const team of espn) {
    const abbr = team.abbr.toUpperCase();
    byAbbr.set(abbr, [...(byAbbr.get(abbr) ?? []), team]);
    for (const name of namesOf(team)) {
      byName.set(name, [...(byName.get(name) ?? []), team]);
    }
  }
  const used = new Set<string>();
  const mapped = new Map<string, SavedCbbTeam>();
  const leftover: GoatCbbTeam[] = [];
  for (const club of goat) {
    const nameHits = [...(byName.get(norm(club.college)) ?? []), ...(byName.get(norm(club.fullName)) ?? [])];
    const hit = takeHit(nameHits, used);
    if (!hit) {
      leftover.push(club);
      continue;
    }
    used.add(hit.id);
    mapped.set(club.vendorId, hit);
  }
  const missed: string[] = [];
  for (const club of leftover) {
    const abbrHits = (byAbbr.get(club.abbr) ?? []).filter((team) => namesAgree(club, team));
    const hit = takeHit(abbrHits, used);
    if (!hit) {
      missed.push(`${club.abbr} ${club.fullName}`);
      continue;
    }
    used.add(hit.id);
    mapped.set(club.vendorId, hit);
  }
  const teams: SavedCbbTeam[] = [];
  const ids: SavedCbbIdMap[] = [];
  for (const club of goat) {
    const hit = mapped.get(club.vendorId);
    if (!hit) continue;
    ids.push({ vendorId: club.vendorId, id: hit.id });
    teams.push({
      ...hit,
      abbr: club.abbr,
      nickname: club.nickname,
      fullName: club.fullName,
      city: club.college,
    });
  }
  return { teams: teams.sort((a, b) => a.abbr.localeCompare(b.abbr) || a.id.localeCompare(b.id)), ids, missed };
}

function statusOf(value: unknown): SavedCbbGame["status"] {
  const state = text(value)?.toLowerCase() ?? "";
  if (state === "final") return "final";
  if (state === "in_progress") return "live";
  if (state === "postponed" || state === "canceled" || state === "cancelled" || state === "abandoned") return "postponed";
  return "scheduled";
}

function scoreOf(status: SavedCbbGame["status"], value: unknown): number | null {
  if (status !== "final" && status !== "live") return null;
  return counting(value);
}

function halvesOf(first: unknown, second: unknown, overtime: unknown): number[] | null {
  const rows = [counting(first), counting(second)];
  if (Array.isArray(overtime)) {
    for (const entry of overtime) rows.push(counting(entry));
  }
  if (rows.every((row) => row === null)) return null;
  if (rows[0] === null || rows[1] === null) return null;
  return rows.flatMap((row) => (row === null ? [] : [row]));
}

export interface GoatCbbGameDraft {
  vendorId: string;
  date: string;
  startsAt: string;
  status: SavedCbbGame["status"];
  awayVendor: string;
  homeVendor: string;
  awayScore: number | null;
  homeScore: number | null;
  awayHalves: number[] | null;
  homeHalves: number[] | null;
}

/** One BallDontLie game, still on vendor team ids. */
export function goatCbbGame(value: unknown): GoatCbbGameDraft | null {
  const row = record(value);
  if (!row) return null;
  const vendorId = idOf(row.id);
  const startsAt = text(row.date);
  const home = goatCbbTeam(row.home_team);
  const away = goatCbbTeam(row.visitor_team);
  if (!vendorId || !startsAt || !home || !away) return null;
  const status = statusOf(row.status_state ?? row.status);
  return {
    vendorId,
    date: cbbSlateDate(startsAt),
    startsAt,
    status,
    awayVendor: away.vendorId,
    homeVendor: home.vendorId,
    awayScore: scoreOf(status, row.away_score),
    homeScore: scoreOf(status, row.home_score),
    awayHalves: status === "live" || status === "final" ? halvesOf(row.away_score_h1, row.away_score_h2, row.away_ot_scores) : null,
    homeHalves: status === "live" || status === "final" ? halvesOf(row.home_score_h1, row.home_score_h2, row.home_ot_scores) : null,
  };
}

export function goatCbbGames(payload: unknown): GoatCbbGameDraft[] {
  return pageRows(payload).flatMap((row) => {
    const game = goatCbbGame(row);
    return game ? [game] : [];
  });
}

/** Public game row. Team ids are ESPN ids. Neutral stays null until ESPN posts the flag. */
export function savedCbbGameFromGoat(draft: GoatCbbGameDraft, teams: ReadonlyMap<string, string>, gameId: string): SavedCbbGame | null {
  const away = teams.get(draft.awayVendor);
  const home = teams.get(draft.homeVendor);
  if (!away || !home) return null;
  return {
    id: gameId,
    date: draft.date,
    startsAt: draft.startsAt,
    status: draft.status,
    away,
    home,
    awayScore: draft.awayScore,
    homeScore: draft.homeScore,
    awayHalves: draft.awayHalves,
    homeHalves: draft.homeHalves,
    neutral: null,
    venue: null,
  };
}

/** One box-score row. Starter stays null: the feed has no starter flag. */
export function goatCbbBox(value: unknown, games: ReadonlyMap<string, SavedCbbGame>, teams: ReadonlyMap<string, string>, players: Map<string, string>): SavedCbbPlayerGame | null {
  const row = record(value);
  const player = record(row?.player);
  const team = goatCbbTeam(row?.team);
  const gameVendor = idOf(record(row?.game)?.id);
  if (!row || !player || !team || !gameVendor) return null;
  const game = games.get(gameVendor);
  const teamId = teams.get(team.vendorId);
  const vendorPlayer = idOf(player.id);
  const first = text(player.first_name);
  const last = text(player.last_name);
  const name = [first, last].filter(Boolean).join(" ");
  if (!game || !teamId || !vendorPlayer || !name) return null;
  const playerId = players.get(vendorPlayer) ?? vendorPlayer;
  players.set(vendorPlayer, playerId);
  const min = minutesOf(row.min);
  const played = min !== null;
  return {
    gameId: game.id,
    date: game.date,
    team: teamId,
    playerId,
    name,
    position: text(player.position) ?? "",
    min,
    pts: played ? counting(row.pts) : null,
    reb: played ? counting(row.reb) : null,
    ast: played ? counting(row.ast) : null,
    fg3m: played ? counting(row.fg3m) : null,
    fgm: played ? counting(row.fgm) : null,
    fga: played ? counting(row.fga) : null,
    starter: null,
  };
}

const BOOK_NAME: Record<string, BookId> = {
  fanduel: "FD",
  draftkings: "DK",
  betmgm: "MGM",
  caesars: "CZR",
  pinnacle: "PIN",
};

function bookOf(value: unknown): BookId | null {
  const name = text(value)?.toLowerCase().replace(/\s+/g, "") ?? "";
  return BOOK_NAME[name] ?? null;
}

function american(value: unknown): number | null {
  const n = counting(value);
  if (n === null || n === 0 || Math.abs(n) >= 10_000) return null;
  return n;
}

function lineNumber(value: unknown): number | null {
  return finite(value);
}

/** One book's posted prices. Fanatics, BetRivers, and prediction markets stay out. */
export function goatCbbOdds(value: unknown, games: ReadonlyMap<string, SavedCbbGame>): SavedCbbOdds | null {
  const row = record(value);
  if (!row) return null;
  const book = bookOf(row.vendor);
  const game = games.get(idOf(row.game_id) ?? "");
  if (!book || !game) return null;
  const odds: SavedCbbOdds = {
    gameId: game.id,
    date: game.date,
    book,
    spread: {
      away: { line: lineNumber(row.spread_away_value), price: american(row.spread_away_odds) },
      home: { line: lineNumber(row.spread_home_value), price: american(row.spread_home_odds) },
    },
    moneyline: {
      away: { line: null, price: american(row.moneyline_away_odds) },
      home: { line: null, price: american(row.moneyline_home_odds) },
    },
    total: {
      over: { line: lineNumber(row.total_value), price: american(row.total_over_odds) },
      under: { line: lineNumber(row.total_value), price: american(row.total_under_odds) },
    },
  };
  const posted =
    odds.spread.away.price !== null ||
    odds.spread.home.price !== null ||
    odds.moneyline.away.price !== null ||
    odds.moneyline.home.price !== null ||
    odds.total.over.price !== null ||
    odds.total.under.price !== null;
  return posted ? odds : null;
}

function recordPair(value: unknown): { wins: number; losses: number } | null {
  const raw = text(value);
  if (!raw) return null;
  const match = /^(\d+)-(\d+)$/.exec(raw);
  if (!match) return null;
  return { wins: Number(match[1]), losses: Number(match[2]) };
}

/** One conference table row, joined later to an ESPN team id. */
export function goatCbbStanding(value: unknown, teams: ReadonlyMap<string, string>): SavedCbbStanding | null {
  const row = record(value);
  const team = goatCbbTeam(row?.team);
  const conference = text(record(row?.conference)?.short_name) ?? text(record(row?.conference)?.name) ?? text(row?.conference);
  if (!row || !team || !conference) return null;
  const id = teams.get(team.vendorId);
  if (!id) return null;
  return {
    team: id,
    conference: conference.replace(/\s+Conference$/i, "").trim(),
    conferenceRank: whole(row.playoff_seed) ?? whole(row.conference_rank) ?? whole(row.rank),
    wins: counting(row.wins),
    losses: counting(row.losses),
    home: recordPair(row.home_record),
    road: recordPair(row.away_record) ?? recordPair(row.road_record),
  };
}

/** AP ranks from one rankings page. Coach ranks stay out. */
export function goatCbbPollRanks(payload: unknown, teams: ReadonlyMap<string, string>): { week: number; ranks: SavedCbbPollRank[] } | null {
  const ranks: SavedCbbPollRank[] = [];
  let week: number | null = null;
  for (const entry of pageRows(payload)) {
    const row = record(entry);
    if (!row || text(row.poll)?.toLowerCase() !== "ap") continue;
    const rank = whole(row.rank);
    const team = goatCbbTeam(row.team);
    const weekNo = whole(row.week);
    if (rank === null || rank < 1 || !team || weekNo === null) continue;
    const id = teams.get(team.vendorId);
    if (!id) continue;
    week = weekNo;
    ranks.push({ team: id, rank, abbr: team.abbr, name: team.fullName });
  }
  return week === null || ranks.length === 0 ? null : { week, ranks: ranks.sort((a, b) => a.rank - b.rank) };
}

export function goatCbbPoll(week: number, publishedAt: string, ranks: SavedCbbPollRank[]): SavedCbbPoll | null {
  if (!publishedAt || ranks.length === 0) return null;
  return { week, publishedAt, ranks };
}

/** One play. Court spots stay null. */
export function goatCbbPlay(value: unknown): SavedPlay | null {
  const row = record(value);
  if (!row) return null;
  const order = whole(row.order);
  const period = whole(row.period);
  const type = text(row.type);
  const playText = text(row.text);
  if (order === null || period === null || !type || !playText) return null;
  return {
    order,
    type,
    text: playText,
    homeScore: counting(row.home_score),
    awayScore: counting(row.away_score),
    period,
    clock: text(row.clock),
    scoring: row.scoring_play === true,
    shooting: row.shooting_play === true || isCbbFieldGoal(type),
    scoreValue: counting(row.score_value),
    pointsAttempted:
      row.shooting_play === true || isCbbFieldGoal(type)
        ? /\bthree\b/i.test(playText) || counting(row.score_value) === 3
          ? 3
          : 2
        : /MadeFreeThrow|Free Throw/i.test(type)
          ? 1
          : null,
    team: text(record(row.team)?.abbreviation),
    x: null,
    y: null,
    participants: [],
    names: [],
  };
}

export function goatCbbPlays(payload: unknown): SavedPlay[] {
  return pageRows(payload)
    .flatMap((row) => {
      const play = goatCbbPlay(row);
      return play ? [play] : [];
    })
    .sort((a, b) => a.order - b.order);
}

/** ESPN scoreboard or schedule games, keyed by date and the two ESPN team ids. */
export function espnGameKey(date: string, away: string, home: string): string {
  return `${date}|${away}|${home}`;
}
