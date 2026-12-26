/**
 * Play-by-play saved for the mockup Live game. The website reads this file
 * and does not call the vendor. A missing coordinate or clock stays null.
 */

export interface SavedPlay {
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
  /** Points the shot was worth. Null when the play is not a shot. */
  pointsAttempted: number | null;
  team: string | null;
  x: number | null;
  y: number | null;
  participants: number[];
  /** Names in the same order as `participants`. Empty when the feed gave none. */
  names: string[];
}

export interface SavedPlayGame {
  vendorId: number;
  date: string;
  away: string;
  home: string;
  plays: SavedPlay[];
  /** `"live"` while the game is on. Missing or `"final"` means the tape is frozen. */
  held?: "live" | "final";
  /** Cursor used to fetch the last BallDontLie page. A live refresh starts there. */
  pageCursor?: number;
}

/** ESPN abbreviations that differ from the ones on the saved schedule. */
const ESPN_ABBR: Record<string, string> = {
  NY: "NYK",
  GS: "GSW",
  NO: "NOP",
  SA: "SAS",
  UTAH: "UTA",
  WSH: "WAS",
  PHO: "PHX",
};

export function clubAbbr(value: string): string {
  return ESPN_ABBR[value] ?? value;
}

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function integer(value: unknown): number | null {
  return typeof value === "number" && Number.isInteger(value) ? value : null;
}

function finite(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

function whole(value: unknown): number | null {
  if (typeof value === "number" && Number.isInteger(value)) return value;
  if (typeof value === "string" && /^-?\d+$/.test(value.trim())) return Number(value.trim());
  return null;
}

/** ESPN uses a large sentinel when a play has no spot on the floor. */
function courtSpot(value: unknown): number | null {
  const n = finite(value);
  if (n === null || Math.abs(n) > 100) return null;
  return n;
}

/** One play from a BallDontLie body. A row with no order or period is left out. */
export function savedPlay(value: unknown): SavedPlay | null {
  const row = record(value);
  if (!row) return null;
  const order = integer(row.order);
  const period = integer(row.period);
  const type = text(row.type);
  const playText = text(row.text);
  if (order === null || period === null || !type || !playText) return null;
  const team = record(row.team);
  const abbr = text(team?.abbreviation);
  const participants = Array.isArray(row.participants) ? row.participants.flatMap((id) => (integer(id) === null ? [] : [id as number])) : [];
  return {
    order,
    type,
    text: playText,
    homeScore: integer(row.home_score),
    awayScore: integer(row.away_score),
    period,
    clock: text(row.clock),
    scoring: row.scoring_play === true,
    shooting: row.shooting_play === true,
    scoreValue: integer(row.score_value),
    pointsAttempted: integer(row.points_attempted) ?? (row.shooting_play === true ? integer(row.score_value) : null),
    team: abbr,
    x: courtSpot(row.coordinate_x),
    y: courtSpot(row.coordinate_y),
    participants,
    names: [],
  };
}

/** The plays in one BallDontLie response, in order. */
export function savedPlaysFromResponse(payload: unknown): SavedPlay[] {
  const body = record(payload);
  const rows = Array.isArray(body?.data) ? body.data : Array.isArray(payload) ? payload : [];
  return rows
    .flatMap((row) => {
      const play = savedPlay(row);
      return play ? [play] : [];
    })
    .sort((a, b) => a.order - b.order);
}

interface EspnRoster {
  names: Map<number, string>;
  teams: Map<string, string>;
}

function espnRoster(payload: unknown): EspnRoster {
  const names = new Map<number, string>();
  const teams = new Map<string, string>();
  const body = record(payload);
  const box = record(body?.boxscore);
  const sides = Array.isArray(box?.players) ? box.players : [];
  for (const side of sides) {
    const row = record(side);
    const team = record(row?.team);
    const teamId = text(team?.id) ?? (integer(team?.id) === null ? null : String(team?.id));
    const abbr = text(team?.abbreviation);
    if (teamId && abbr) teams.set(teamId, clubAbbr(abbr));
    const groups = Array.isArray(row?.statistics) ? row.statistics : [];
    for (const group of groups) {
      const athletes = Array.isArray(record(group)?.athletes) ? (record(group)?.athletes as unknown[]) : [];
      for (const athlete of athletes) {
        const person = record(record(athlete)?.athlete);
        const id = whole(person?.id);
        const name = text(person?.displayName);
        if (id !== null && name) names.set(id, name);
      }
    }
  }
  return { names, teams };
}

/** One play from an ESPN summary. A row with no sequence or period is left out. */
export function savedPlayFromEspn(value: unknown, roster: EspnRoster): SavedPlay | null {
  const row = record(value);
  if (!row) return null;
  const order = whole(row.sequenceNumber);
  const period = integer(record(row.period)?.number);
  const type = text(record(row.type)?.text);
  const playText = text(row.text);
  if (order === null || period === null || !type || !playText) return null;
  const teamId = text(record(row.team)?.id) ?? (integer(record(row.team)?.id) === null ? null : String(record(row.team)?.id));
  const participants: number[] = [];
  const names: string[] = [];
  if (Array.isArray(row.participants)) {
    for (const entry of row.participants) {
      const id = whole(record(record(entry)?.athlete)?.id);
      if (id === null) continue;
      participants.push(id);
      names.push(roster.names.get(id) ?? "");
    }
  }
  const coordinate = record(row.coordinate);
  const shooting = row.shootingPlay === true;
  return {
    order,
    type,
    text: playText.replace(/\s+/g, " ").trim(),
    homeScore: integer(row.homeScore),
    awayScore: integer(row.awayScore),
    period,
    clock: text(record(row.clock)?.displayValue),
    scoring: row.scoringPlay === true,
    shooting,
    scoreValue: integer(row.scoreValue),
    pointsAttempted: shooting ? integer(row.pointsAttempted) : null,
    team: teamId ? (roster.teams.get(teamId) ?? null) : null,
    x: courtSpot(coordinate?.x),
    y: courtSpot(coordinate?.y),
    participants,
    names,
  };
}

function wallclockMs(value: unknown): number | null {
  const stamp = text(record(value)?.wallclock);
  if (!stamp) return null;
  const ms = Date.parse(stamp);
  return Number.isFinite(ms) ? ms : null;
}

/** Seconds left on the clock. "4:45" is 285. "53.4" is 53.4. */
export function clockSeconds(clock: string | null): number | null {
  if (!clock) return null;
  const trimmed = clock.trim();
  const parts = /^(\d+):(\d+(?:\.\d+)?)$/.exec(trimmed);
  if (parts) return Number(parts[1]) * 60 + Number(parts[2]);
  if (/^\d+(?:\.\d+)?$/.test(trimmed)) return Number(trimmed);
  return null;
}

/**
 * The plays in one ESPN summary, in game order.
 * ESPN's sequence number is the order a play was logged, which is not always
 * the order it happened, so wallclock comes first.
 */
export function savedPlaysFromEspn(payload: unknown): SavedPlay[] {
  const body = record(payload);
  const rows = Array.isArray(body?.plays) ? body.plays : [];
  const roster = espnRoster(payload);
  return rows
    .flatMap((row) => {
      const play = savedPlayFromEspn(row, roster);
      if (!play) return [];
      return [{ play, wall: wallclockMs(row) }];
    })
    .sort((a, b) => {
      if (a.wall !== null && b.wall !== null && a.wall !== b.wall) return a.wall - b.wall;
      if (a.play.period !== b.play.period) return a.play.period - b.play.period;
      const aClock = clockSeconds(a.play.clock);
      const bClock = clockSeconds(b.play.clock);
      if (aClock !== null && bClock !== null && aClock !== bClock) return bClock - aClock;
      return a.play.order - b.play.order;
    })
    .map((row) => row.play);
}
