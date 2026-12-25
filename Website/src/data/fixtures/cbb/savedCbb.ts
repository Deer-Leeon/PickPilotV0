/**
 * Reducers for the saved 2026-27 college slice. The pull script writes the
 * files. The website reads them and does not call a vendor.
 */

import type { BookId, CollegeProp } from "../../types";

export const CBB_SEASON = 2026;
export const CBB_CAST_SIZE = 5;

export interface SavedCbbTeam {
  id: string;
  abbr: string;
  city: string;
  nickname: string;
  fullName: string;
  color: string;
  conference: string | null;
}

export interface SavedCbbVenue {
  id: string | null;
  name: string;
  city: string;
  state: string | null;
}

export interface SavedCbbGame {
  id: string;
  date: string;
  startsAt: string;
  status: "final" | "scheduled" | "live" | "postponed";
  away: string;
  home: string;
  awayScore: number | null;
  homeScore: number | null;
  awayHalves: number[] | null;
  homeHalves: number[] | null;
  /** True or false when the feed posted the flag. Null when it did not. */
  neutral: boolean | null;
  /** ESPN floor for this game. Null when the feed left it blank. */
  venue?: SavedCbbVenue | null;
}

export interface SavedCbbPlayerGame {
  gameId: string;
  date: string;
  team: string;
  playerId: string;
  name: string;
  position: string;
  min: number | null;
  pts: number | null;
  reb: number | null;
  ast: number | null;
  fg3m: number | null;
  /** Field goals made and attempted. Null when the feed left the column blank or he did not play. */
  fgm: number | null;
  fga: number | null;
  starter: boolean | null;
}

export interface SavedCbbStanding {
  team: string;
  conference: string;
  conferenceRank: number | null;
  wins: number | null;
  losses: number | null;
  home: { wins: number; losses: number } | null;
  road: { wins: number; losses: number } | null;
}

export interface SavedCbbPollRank {
  team: string;
  rank: number;
  abbr: string;
  name: string;
}

export interface SavedCbbPoll {
  week: number;
  publishedAt: string;
  ranks: SavedCbbPollRank[];
}

export interface SavedCbbLineSide {
  line: number | null;
  price: number | null;
}

export interface SavedCbbOdds {
  gameId: string;
  date: string;
  book: BookId;
  spread: { away: SavedCbbLineSide; home: SavedCbbLineSide };
  moneyline: { away: SavedCbbLineSide; home: SavedCbbLineSide };
  total: { over: SavedCbbLineSide; under: SavedCbbLineSide };
}

/** One posted college player prop. `playerId` is the box-score id, without the `cbb-` prefix. */
export type SavedCbbProp = CollegeProp;

export interface SavedCbbPlayGame {
  gameId: string;
  date: string;
  away: string;
  home: string;
  plays: {
    order: number;
    type: string;
    text: string;
    homeScore: number | null;
    awayScore: number | null;
    period: number;
    clock: string | null;
    scoring: boolean;
    shooting: boolean;
    scoreValue: number | null;
    pointsAttempted: number | null;
    team: string | null;
    x: number | null;
    y: number | null;
    participants: number[];
    names: string[];
  }[];
}

export interface SavedCbbClubs {
  season: number;
  clubs: string[];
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

/** Eastern calendar day of tip. */
export function cbbSlateDate(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

/** One row per saved game id. A later copy replaces an earlier one. */
export function uniqueSavedCbbGames(games: readonly SavedCbbGame[]): SavedCbbGame[] {
  const rows = new Map<string, SavedCbbGame>();
  for (const game of games) rows.set(game.id, game);
  return [...rows.values()];
}

function hexColor(value: unknown): string {
  const raw = text(value);
  if (!raw) return "#6B7280";
  return raw.startsWith("#") ? raw : `#${raw}`;
}

function conferenceName(value: string): string {
  return value.replace(/\s+Conference$/i, "").trim();
}

/** One club from an ESPN team object. A row with no id or abbreviation is left out. */
export function savedCbbTeam(value: unknown, conference: string | null = null): SavedCbbTeam | null {
  const row = record(value);
  if (!row) return null;
  const id = idOf(row.id);
  const abbr = text(row.abbreviation);
  if (!id || !abbr) return null;
  const city = text(row.location) ?? abbr;
  const nickname = text(row.name) ?? text(row.nickname) ?? abbr;
  const fullName = text(row.displayName) ?? `${city} ${nickname}`;
  return { id, abbr: abbr.toUpperCase(), city, nickname, fullName, color: hexColor(row.color), conference };
}

/** The club's saved conference, or the one on its standing when the club left it blank. */
export function savedCbbConference(team: Pick<SavedCbbTeam, "id" | "conference">, standings: readonly SavedCbbStanding[]): string | null {
  if (team.conference) return team.conference;
  const conference = standings.find((row) => row.team === team.id)?.conference.trim();
  return conference ? conference : null;
}

/** Clubs with a blank conference filled from the saved standings. */
export function savedCbbTeamsWithConference(teams: readonly SavedCbbTeam[], standings: readonly SavedCbbStanding[]): SavedCbbTeam[] {
  return teams.map((team) => {
    const conference = savedCbbConference(team, standings);
    return conference === team.conference ? team : { ...team, conference };
  });
}

function statusOf(value: unknown): SavedCbbGame["status"] {
  const type = record(record(value)?.type);
  const name = text(type?.name) ?? "";
  const state = text(type?.state) ?? "";
  if (type?.completed === true || name.includes("FINAL") || state === "post") return "final";
  if (name.includes("POSTPONED") || name.includes("CANCELED") || name.includes("CANCELLED")) return "postponed";
  if (state === "in") return "live";
  return "scheduled";
}

function scoreOf(status: SavedCbbGame["status"], value: unknown): number | null {
  if (status !== "final" && status !== "live") return null;
  const row = record(value);
  const n = finite(row?.value) ?? finite(row?.displayValue) ?? finite(value) ?? whole(row?.displayValue);
  return n === null ? null : n;
}

function halvesOf(value: unknown): number[] | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  const rows = value.flatMap((entry) => {
    const n = finite(record(entry)?.value) ?? finite(record(entry)?.displayValue) ?? finite(entry);
    return n === null ? [] : [n];
  });
  return rows.length === 0 ? null : rows;
}

function competitor(side: unknown): { id: string; homeAway: "home" | "away"; score: unknown; halves: unknown } | null {
  const row = record(side);
  const team = record(row?.team);
  const id = idOf(team?.id) ?? idOf(row?.id);
  const homeAway = row?.homeAway === "home" || row?.homeAway === "away" ? row.homeAway : null;
  if (!id || !homeAway) return null;
  return { id, homeAway, score: row?.score, halves: row?.linescores };
}

/** Neutral only when the feed posted the flag. Location text is never read. */
export function neutralFlag(value: unknown): boolean | null {
  return value === true ? true : value === false ? false : null;
}

/** The posted floor. A venue with neither a name nor a city is left out. */
export function savedCbbVenue(value: unknown): SavedCbbVenue | null {
  const row = record(value);
  if (!row) return null;
  const address = record(row.address);
  const name = text(row.fullName) ?? text(row.name);
  const city = text(address?.city) ?? text(row.city);
  const state = text(address?.state) ?? text(row.state);
  if (!name && !city) return null;
  return { id: idOf(row.id), name: name ?? city ?? "", city: city ?? "", state };
}

/** One game from an ESPN schedule event or a summary header. */
export function savedCbbGame(value: unknown): SavedCbbGame | null {
  const event = record(value);
  if (!event) return null;
  const competition = Array.isArray(event.competitions) ? record(event.competitions[0]) : event;
  if (!competition) return null;
  const id = idOf(event.id) ?? idOf(competition.id);
  const startsAt = text(event.date) ?? text(competition.date);
  if (!id || !startsAt) return null;
  const sides = Array.isArray(competition.competitors) ? competition.competitors.map(competitor) : [];
  const away = sides.find((side) => side?.homeAway === "away");
  const home = sides.find((side) => side?.homeAway === "home");
  if (!away || !home) return null;
  const status = statusOf(competition.status ?? event.status);
  return {
    id,
    date: cbbSlateDate(startsAt),
    startsAt,
    status,
    away: away.id,
    home: home.id,
    awayScore: scoreOf(status, away.score),
    homeScore: scoreOf(status, home.score),
    awayHalves: halvesOf(away.halves),
    homeHalves: halvesOf(home.halves),
    neutral: neutralFlag(competition.neutralSite),
    venue: savedCbbVenue(competition.venue),
  };
}

/** Games from one ESPN team schedule. */
export function savedCbbGamesFromSchedule(payload: unknown): SavedCbbGame[] {
  const events = Array.isArray(record(payload)?.events) ? (record(payload)?.events as unknown[]) : [];
  const games: SavedCbbGame[] = [];
  const seen = new Set<string>();
  for (const event of events) {
    const game = savedCbbGame(event);
    if (!game || seen.has(game.id)) continue;
    seen.add(game.id);
    games.push(game);
  }
  return games;
}

/** Clubs named on a schedule, keyed by ESPN id. */
export function savedCbbTeamsFromSchedule(payload: unknown): SavedCbbTeam[] {
  const events = Array.isArray(record(payload)?.events) ? (record(payload)?.events as unknown[]) : [];
  const teams = new Map<string, SavedCbbTeam>();
  for (const event of events) {
    const competition = record(Array.isArray(record(event)?.competitions) ? (record(event)?.competitions as unknown[])[0] : null);
    const sides = Array.isArray(competition?.competitors) ? competition.competitors : [];
    for (const side of sides) {
      const team = savedCbbTeam(record(side)?.team);
      if (team) teams.set(team.id, team);
    }
  }
  return [...teams.values()];
}

function madeAttempt(value: unknown): number | null {
  const raw = text(value);
  if (!raw) return whole(value);
  const made = raw.split("-")[0];
  return made ? whole(made) : null;
}

/** "3-9" -> 9. A blank or a bare number is no attempt count. */
function attempted(value: unknown): number | null {
  const raw = text(value);
  if (!raw || !raw.includes("-")) return null;
  const attempts = raw.split("-")[1];
  return attempts ? whole(attempts) : null;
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

function counting(value: unknown): number | null {
  if (value === undefined || value === null || value === "" || value === "--" || value === "-") return null;
  return whole(value) ?? finite(value);
}

/** Box-score rows for the gallery clubs in one ESPN summary. */
export function savedCbbBoxesFromSummary(payload: unknown, game: SavedCbbGame, clubs: ReadonlySet<string>): SavedCbbPlayerGame[] {
  const box = record(record(payload)?.boxscore);
  const sides = Array.isArray(box?.players) ? box.players : [];
  const rows: SavedCbbPlayerGame[] = [];
  for (const side of sides) {
    const teamId = idOf(record(record(side)?.team)?.id);
    if (!teamId || !clubs.has(teamId)) continue;
    const groups = Array.isArray(record(side)?.statistics) ? (record(side)?.statistics as unknown[]) : [];
    for (const group of groups) {
      const labels = Array.isArray(record(group)?.labels) ? (record(group)?.labels as unknown[]).map((label) => String(label)) : [];
      const athletes = Array.isArray(record(group)?.athletes) ? (record(group)?.athletes as unknown[]) : [];
      const index = (name: string) => labels.indexOf(name);
      for (const athlete of athletes) {
        const row = record(athlete);
        const person = record(row?.athlete);
        const playerId = idOf(person?.id);
        const name = text(person?.displayName);
        if (!playerId || !name) continue;
        const stats = Array.isArray(row?.stats) ? row.stats : [];
        const at = (name: string) => {
          const i = index(name);
          return i >= 0 ? stats[i] : undefined;
        };
        const dnp = row?.didNotPlay === true;
        rows.push({
          gameId: game.id,
          date: game.date,
          team: teamId,
          playerId,
          name,
          position: text(record(person?.position)?.abbreviation) ?? "",
          min: dnp ? null : minutesOf(at("MIN")),
          pts: dnp ? null : counting(at("PTS")),
          reb: dnp ? null : counting(at("REB")),
          ast: dnp ? null : counting(at("AST")),
          fg3m: dnp ? null : madeAttempt(at("3PT")),
          fgm: dnp ? null : madeAttempt(at("FG")),
          fga: dnp ? null : attempted(at("FG")),
          starter: row?.starter === true ? true : row?.starter === false ? false : null,
        });
      }
    }
  }
  return rows;
}

/** Fill halves from a summary header when the schedule left them out. */
export function halvesFromSummary(payload: unknown): { away: number[] | null; home: number[] | null } {
  const header = record(record(payload)?.header);
  const competition = Array.isArray(header?.competitions) ? record(header.competitions[0]) : null;
  const sides = Array.isArray(competition?.competitors) ? competition.competitors : [];
  const half = (homeAway: "home" | "away") => halvesOf(record(sides.find((side) => record(side)?.homeAway === homeAway))?.linescores);
  return { away: half("away"), home: half("home") };
}

const BOOK_NAME: Record<string, BookId> = {
  fanduel: "FD",
  "draft kings": "DK",
  draftkings: "DK",
  betmgm: "MGM",
  caesars: "CZR",
  pinnacle: "PIN",
};

function bookOf(value: unknown): BookId | null {
  const name = text(record(value)?.name)?.toLowerCase() ?? text(value)?.toLowerCase();
  if (!name) return null;
  return BOOK_NAME[name] ?? null;
}

function american(value: unknown): number | null {
  const raw = text(value) ?? (typeof value === "number" ? String(value) : null);
  if (!raw || raw.toUpperCase() === "OFF" || raw.toUpperCase() === "EVEN") return raw?.toUpperCase() === "EVEN" ? 100 : null;
  const n = Number(raw.replace("+", ""));
  return Number.isFinite(n) && n !== 0 ? n : null;
}

function lineNumber(value: unknown): number | null {
  const raw = text(value);
  if (!raw) return finite(value);
  const cleaned = raw.replace(/^[ou]/i, "").replace("+", "");
  return finite(cleaned);
}

function sideFrom(value: unknown, when: "open" | "close"): SavedCbbLineSide {
  const row = record(record(value)?.[when]);
  return { line: lineNumber(row?.line), price: american(row?.odds) };
}

function pickcenterRows(payload: unknown): Record<string, unknown>[] {
  const rows = record(payload)?.pickcenter;
  return Array.isArray(rows) ? rows.flatMap((row) => (record(row) ? [record(row)!] : [])) : [];
}

const BOOK_ORDER: BookId[] = ["FD", "DK", "MGM", "CZR", "PIN"];

function chosenPick(payload: unknown): Record<string, unknown> | null {
  const rows = pickcenterRows(payload);
  const ranked = [...rows].sort((a, b) => {
    const aBook = bookOf(a.provider);
    const bBook = bookOf(b.provider);
    return (aBook ? BOOK_ORDER.indexOf(aBook) : 99) - (bBook ? BOOK_ORDER.indexOf(bBook) : 99);
  });
  return ranked.find((row) => bookOf(row.provider)) ?? null;
}

function oddsFromPick(pick: Record<string, unknown>, game: SavedCbbGame, when: "open" | "close"): SavedCbbOdds | null {
  const book = bookOf(pick.provider);
  if (!book) return null;
  const spread = record(pick.pointSpread);
  const money = record(pick.moneyline);
  const total = record(pick.total);
  const odds: SavedCbbOdds = {
    gameId: game.id,
    date: game.date,
    book,
    spread: { away: sideFrom(spread?.away, when), home: sideFrom(spread?.home, when) },
    moneyline: {
      away: { line: null, price: american(record(record(money?.away)?.[when])?.odds) },
      home: { line: null, price: american(record(record(money?.home)?.[when])?.odds) },
    },
    total: { over: sideFrom(total?.over, when), under: sideFrom(total?.under, when) },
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

/** Opening and latest prices from one ESPN summary. A missing side stays null. */
export function savedCbbOddsFromSummary(payload: unknown, game: SavedCbbGame): { open: SavedCbbOdds | null; latest: SavedCbbOdds | null } {
  const pick = chosenPick(payload);
  if (!pick) return { open: null, latest: null };
  return { open: oddsFromPick(pick, game, "open"), latest: oddsFromPick(pick, game, "close") };
}

function recordPair(value: unknown): { wins: number; losses: number } | null {
  const raw = text(value);
  if (!raw) return null;
  const match = /^(\d+)-(\d+)$/.exec(raw);
  if (!match) return null;
  return { wins: Number(match[1]), losses: Number(match[2]) };
}

function firstStat(stats: unknown[], name: string): Record<string, unknown> | null {
  for (const entry of stats) {
    const row = record(entry);
    if (row && text(row.name) === name) return row;
  }
  return null;
}

/** Conference tables from ESPN standings. Place is the club's spot in that list. */
export function savedCbbStandingsFromEspn(payload: unknown): SavedCbbStanding[] {
  const children = Array.isArray(record(payload)?.children) ? (record(payload)?.children as unknown[]) : [];
  const rows: SavedCbbStanding[] = [];
  for (const child of children) {
    const conference = conferenceName(text(record(child)?.name) ?? text(record(child)?.abbreviation) ?? "");
    if (!conference) continue;
    const entries = Array.isArray(record(record(child)?.standings)?.entries) ? (record(record(child)?.standings)?.entries as unknown[]) : [];
    entries.forEach((entry, index) => {
      const teamId = idOf(record(record(entry)?.team)?.id);
      if (!teamId) return;
      const stats = Array.isArray(record(entry)?.stats) ? (record(entry)?.stats as unknown[]) : [];
      const wins = whole(firstStat(stats, "wins")?.value) ?? counting(firstStat(stats, "wins")?.displayValue);
      const losses = whole(firstStat(stats, "losses")?.value) ?? counting(firstStat(stats, "losses")?.displayValue);
      rows.push({
        team: teamId,
        conference,
        conferenceRank: index + 1,
        wins,
        losses,
        home: recordPair(firstStat(stats, "Home")?.displayValue),
        road: recordPair(firstStat(stats, "Road")?.displayValue),
      });
    });
  }
  return rankCbbStandings(rows);
}

/** Place is the club's spot in its conference list: winning percentage, then wins. */
export function rankCbbStandings(rows: readonly SavedCbbStanding[]): SavedCbbStanding[] {
  const ranked = rows.map((row) => ({ ...row }));
  const conferences = [...new Set(ranked.map((row) => row.conference))];
  for (const conference of conferences) {
    const group = ranked
      .filter((row) => row.conference === conference)
      .sort((a, b) => {
        const aGames = (a.wins ?? 0) + (a.losses ?? 0);
        const bGames = (b.wins ?? 0) + (b.losses ?? 0);
        const aPct = a.wins === null || a.losses === null || aGames === 0 ? -1 : a.wins / aGames;
        const bPct = b.wins === null || b.losses === null || bGames === 0 ? -1 : b.wins / bGames;
        return bPct - aPct || (b.wins ?? -1) - (a.wins ?? -1) || a.team.localeCompare(b.team);
      });
    group.forEach((row, index) => {
      row.conferenceRank = row.wins === null || row.losses === null ? null : index + 1;
    });
  }
  return ranked.sort((a, b) => a.conference.localeCompare(b.conference) || (a.conferenceRank ?? 99) - (b.conferenceRank ?? 99) || a.team.localeCompare(b.team));
}

/** Conference tables from a BallDontLie NCAAB standings page, joined later by abbreviation. */
export function savedCbbStandingsFromBdl(payload: unknown): { abbr: string; conference: string; conferenceRank: number | null; wins: number | null; losses: number | null; home: { wins: number; losses: number } | null; road: { wins: number; losses: number } | null }[] {
  const data = Array.isArray(record(payload)?.data) ? (record(payload)?.data as unknown[]) : [];
  const rows = [];
  for (const entry of data) {
    const row = record(entry);
    const team = record(row?.team);
    const abbr = text(team?.abbreviation)?.toUpperCase();
    const conference = text(team?.conference) ?? text(record(row?.conference)?.name) ?? text(row?.conference);
    if (!abbr || !conference) continue;
    rows.push({
      abbr,
      conference: conferenceName(conference),
      conferenceRank: whole(row?.conference_rank) ?? whole(row?.rank),
      wins: whole(row?.wins) ?? counting(row?.wins),
      losses: whole(row?.losses) ?? counting(row?.losses),
      home: recordPair(row?.home_record) ?? recordPair(row?.home),
      road: recordPair(row?.road_record) ?? recordPair(row?.road) ?? recordPair(row?.away_record),
    });
  }
  return rows;
}

function teamIdFromRef(value: unknown): string | null {
  const ref = text(record(value)?.$ref) ?? text(value);
  if (!ref) return idOf(record(value)?.id);
  const match = /\/teams\/(\d+)/.exec(ref);
  return match?.[1] ?? idOf(record(value)?.id);
}

/** One AP poll week. A rank with no team is left out. */
export function savedCbbPoll(payload: unknown, week: number): SavedCbbPoll | null {
  const body = record(payload);
  if (!body) return null;
  const publishedAt = text(body.date) ?? text(body.lastUpdated);
  if (!publishedAt) return null;
  const ranks = Array.isArray(body.ranks) ? body.ranks : [];
  const saved: SavedCbbPollRank[] = [];
  for (const entry of ranks) {
    const row = record(entry);
    const rank = whole(row?.current);
    const team = teamIdFromRef(row?.team);
    if (rank === null || rank < 1 || !team) continue;
    const teamRow = record(row?.team);
    saved.push({
      team,
      rank,
      abbr: text(teamRow?.abbreviation)?.toUpperCase() ?? "",
      name: text(teamRow?.displayName) ?? text(teamRow?.nickname) ?? "",
    });
  }
  return saved.length === 0 ? null : { week, publishedAt, ranks: saved };
}

/** AP poll from the public site rankings payload. */
export function savedCbbPollFromSite(payload: unknown, week: number): SavedCbbPoll | null {
  const rankings = Array.isArray(record(payload)?.rankings) ? (record(payload)?.rankings as unknown[]) : [];
  const ap = rankings.map(record).find((row) => row && /AP/i.test(text(row.name) ?? text(row.shortName) ?? ""));
  return ap ? savedCbbPoll(ap, week) : null;
}

/** Current AP Top 25 club ids, in rank order. */
export function topClubIds(poll: SavedCbbPoll | null, size = CBB_CAST_SIZE): string[] {
  if (!poll) return [];
  return [...poll.ranks].sort((a, b) => a.rank - b.rank).map((row) => row.team).filter((id, index, all) => all.indexOf(id) === index).slice(0, size);
}

/** Merge teams, later rows win. */
export function mergeCbbTeams(rows: readonly SavedCbbTeam[]): SavedCbbTeam[] {
  const teams = new Map<string, SavedCbbTeam>();
  for (const row of rows) {
    const previous = teams.get(row.id);
    if (!previous) {
      teams.set(row.id, row);
      continue;
    }
    teams.set(row.id, {
      ...previous,
      ...row,
      color: row.color === "#6B7280" && previous.color !== "#6B7280" ? previous.color : row.color,
      conference: row.conference ?? previous.conference,
    });
  }
  return [...teams.values()].sort((a, b) => a.abbr.localeCompare(b.abbr) || a.id.localeCompare(b.id));
}
