import type { Team } from "@/data/types";
import type { LiveRosters } from "./liveSummary";

export type { LiveRosters };

/** One play on the saved tape. A missing score, clock, or spot stays null. */
export interface LivePlay {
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
  names: string[];
}

export interface LiveScore {
  away: number | null;
  home: number | null;
}

export interface LivePeriodScore {
  period: number;
  label: string;
  away: number | null;
  home: number | null;
}

export interface LiveRun {
  team: string;
  points: number;
  label: string;
  period: number;
  startOrder: number;
  endOrder: number;
}

export interface LiveShot {
  order: number;
  team: string | null;
  x: number;
  y: number;
  made: boolean;
  three: boolean;
  current: boolean;
  names: string[];
}

export type ShotView = "him" | "both" | "away" | "home";
export type ShotResultView = "all" | "makes" | "misses";

export interface ShotClubs {
  away: string;
  home: string;
}

export interface LiveLeadPoint {
  order: number;
  elapsed: number;
  away: number;
  home: number;
  /** Away minus home. Positive means the away club leads. */
  margin: number;
}

export interface LiveMargin {
  value: number | null;
  label: string;
  leader: "away" | "home" | null;
}

export interface LiveZoneCount {
  made: number;
  attempted: number;
}

export interface LiveShotZones {
  paint: LiveZoneCount;
  mid: LiveZoneCount;
  three: LiveZoneCount;
}

export interface LiveTeamTotals {
  team: string;
  pts: number | null;
  fgm: number | null;
  fga: number | null;
  fg3m: number | null;
  fg3a: number | null;
  ftm: number | null;
  fta: number | null;
  reb: number | null;
  oreb: number | null;
  dreb: number | null;
  ast: number | null;
  stl: number | null;
  blk: number | null;
  tov: number | null;
  pf: number | null;
}

export interface LiveBoxRow {
  name: string;
  team: string | null;
  pts: number | null;
  fgm: number | null;
  fga: number | null;
  fg3m: number | null;
  fg3a: number | null;
  ftm: number | null;
  fta: number | null;
  reb: number | null;
  ast: number | null;
  tov: number | null;
  stl: number | null;
  blk: number | null;
  /** Minutes on the floor, to one decimal. Null when the starters or a substitution were not saved. */
  min: number | null;
  /** The margin while he was on the floor. Null when no starters were saved, or his floor time is unknown. */
  plusMinus: number | null;
}

const RUN_POINTS = 8;

/** NBA quarters of 12 minutes, or college halves of 20. Overtime is 5 either way. */
export type PeriodKind = "quarters" | "halves";

function fold(name: string): string {
  return name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** True when two feeds name the same player. Accents, nicknames, and a dropped suffix still match. */
export function namesMatch(a: string, b: string): boolean {
  const left = fold(a);
  const right = fold(b);
  if (!left || !right) return false;
  if (left === right) return true;
  if (left.startsWith(`${right} `) || right.startsWith(`${left} `)) return true;
  const leftLast = left.split(" ").at(-1);
  const rightLast = right.split(" ").at(-1);
  return Boolean(leftLast && leftLast === rightLast && leftLast.length > 2);
}

function isFreeThrow(play: LivePlay): boolean {
  return /^Free Throw/.test(play.type) || play.type === "MadeFreeThrow";
}

function isFieldGoal(play: LivePlay): boolean {
  return play.shooting && !isFreeThrow(play);
}

function madeShot(play: LivePlay): boolean {
  return play.scoring || /\bmakes\b/i.test(play.text);
}

/** Make or miss for a shooting play, including a free throw. Null when the play is not a shot. */
export function playShotResult(play: LivePlay): "make" | "miss" | null {
  if (!play.shooting) return null;
  return madeShot(play) ? "make" : "miss";
}

/** Points a make scored: 1 for a free throw, 2 or 3 for a field goal. Null when the play is not a make. */
export function playShotPoints(play: LivePlay): number | null {
  if (playShotResult(play) !== "make") return null;
  if (play.scoreValue !== null && play.scoreValue > 0) return play.scoreValue;
  if (isFreeThrow(play)) return 1;
  return isThree(play) ? 3 : 2;
}

function isThree(play: LivePlay): boolean {
  return play.pointsAttempted === 3 || play.scoreValue === 3 || /\bthree\b/i.test(play.text);
}

function isRebound(play: LivePlay): boolean {
  return /Rebound/.test(play.type);
}

function isOffensiveRebound(play: LivePlay): boolean {
  return play.type === "Offensive Rebound";
}

function isDefensiveRebound(play: LivePlay): boolean {
  return play.type === "Defensive Rebound";
}

function isTurnover(play: LivePlay): boolean {
  return /Turnover|Traveling/.test(play.type);
}

function isFoul(play: LivePlay): boolean {
  if (isFreeThrow(play)) return false;
  return /Foul|Charge|Technical/i.test(play.type);
}

function otherClub(team: string | null, away: string, home: string): string | null {
  if (team === away) return home;
  if (team === home) return away;
  return null;
}

/** The player who stole the ball, and the club that steal belongs to. */
export function stealOf(play: LivePlay, away: string, home: string): { name: string; team: string } | null {
  if (play.type === "Steal") {
    const name = actor(play);
    return name && play.team ? { name, team: play.team } : null;
  }
  if (!isTurnover(play) || !/steals/i.test(play.text)) return null;
  const name = play.names[1]?.trim();
  const team = otherClub(play.team, away, home);
  return name && team ? { name, team } : null;
}

/** The player who blocked the shot, and the club that block belongs to. */
export function blockOf(play: LivePlay, away: string, home: string): { name: string; team: string } | null {
  if (play.type === "Block Shot") {
    const name = actor(play);
    return name && play.team ? { name, team: play.team } : null;
  }
  if (!isFieldGoal(play) || madeShot(play) || !/blocks/i.test(play.text)) return null;
  const name = play.names[1]?.trim();
  const team = otherClub(play.team, away, home);
  return name && team ? { name, team } : null;
}

/** Made over attempted. Blank when there were no attempts. */
export function shotPct(made: number | null, attempted: number | null): number | null {
  if (made === null || attempted === null || attempted === 0) return null;
  return made / attempted;
}

function actor(play: LivePlay): string | null {
  const name = play.names[0]?.trim();
  return name ? name : null;
}

/** The last play, or the named order when it is on the tape. */
export function playheadOrder(plays: readonly LivePlay[], order: number | null): number | null {
  if (plays.length === 0) return null;
  if (order !== null && plays.some((play) => play.order === order)) return order;
  return plays[plays.length - 1]?.order ?? null;
}

/** Plays from the tip through the playhead, in order. */
export function playsThrough(plays: readonly LivePlay[], order: number | null): LivePlay[] {
  const head = playheadOrder(plays, order);
  if (head === null) return [];
  const index = plays.findIndex((play) => play.order === head);
  return index < 0 ? [] : plays.slice(0, index + 1);
}

function lastScore(plays: readonly LivePlay[]): LiveScore {
  for (let i = plays.length - 1; i >= 0; i -= 1) {
    const play = plays[i];
    if (!play) continue;
    if (play.awayScore !== null || play.homeScore !== null) {
      return { away: play.awayScore, home: play.homeScore };
    }
  }
  return { away: null, home: null };
}

/** The score on the playhead. A missing side stays null. */
export function scoreAt(plays: readonly LivePlay[], order: number | null): LiveScore {
  return lastScore(playsThrough(plays, order));
}

function scored(score: LiveScore | null | undefined): score is LiveScore & { away: number; home: number } {
  return score != null && score.away !== null && score.home !== null;
}

/**
 * The live score to show. The tape and the scoreboard can arrive at different
 * times, so the one with more points is the later save. A missing score stays
 * missing.
 */
export function liveBoardScore(tape: LiveScore, board: LiveScore | null | undefined): LiveScore {
  if (scored(tape) && scored(board)) return tape.away + tape.home >= board.away + board.home ? tape : board;
  if (scored(board)) return board;
  return tape;
}

export function periodLabel(period: number, kind: PeriodKind = "quarters"): string {
  if (kind === "halves") {
    if (period <= 2) return `H${period}`;
    if (period === 3) return "OT";
    return `${period - 2}OT`;
  }
  if (period <= 4) return `Q${period}`;
  if (period === 5) return "OT";
  return `${period - 4}OT`;
}

function scoreAtPeriodEnd(plays: readonly LivePlay[], period: number): LiveScore {
  const inPeriod = plays.filter((play) => play.period === period);
  return lastScore(inPeriod);
}

function periodPoints(end: LiveScore, before: LiveScore): LiveScore {
  return {
    away: end.away === null || before.away === null ? (end.away === null ? null : end.away) : end.away - before.away,
    home: end.home === null || before.home === null ? (end.home === null ? null : end.home) : end.home - before.home,
  };
}

/**
 * Points each club scored in each period the playhead has reached.
 * A later period stays blank. A missing score stays null.
 */
export function periodLine(plays: readonly LivePlay[], order: number | null, kind: PeriodKind = "quarters"): LivePeriodScore[] {
  const seen = playsThrough(plays, order);
  if (seen.length === 0) return [];
  const lastPeriod = Math.max(...plays.map((play) => play.period), kind === "halves" ? 2 : 4);
  const reached = Math.max(...seen.map((play) => play.period));
  const rows: LivePeriodScore[] = [];
  let before: LiveScore = { away: 0, home: 0 };
  for (let period = 1; period <= lastPeriod; period += 1) {
    if (period > reached) {
      rows.push({ period, label: periodLabel(period, kind), away: null, home: null });
      continue;
    }
    const end = scoreAtPeriodEnd(seen, period);
    const points = periodPoints(end, before);
    rows.push({ period, label: periodLabel(period, kind), away: points.away, home: points.home });
    if (end.away !== null) before = { ...before, away: end.away };
    if (end.home !== null) before = { ...before, home: end.home };
  }
  return rows;
}

/** Unanswered runs of 8 or more, from the scoring plays up to the playhead. */
export function scoringRuns(plays: readonly LivePlay[], order: number | null): LiveRun[] {
  const seen = playsThrough(plays, order).filter((play) => play.scoring && play.team && (play.scoreValue ?? 0) > 0);
  const runs: LiveRun[] = [];
  let team: string | null = null;
  let points = 0;
  let start = 0;
  let end = 0;
  let period = 1;
  const close = () => {
    if (team && points >= RUN_POINTS) {
      runs.push({ team, points, label: `${points}-0`, period, startOrder: start, endOrder: end });
    }
  };
  for (const play of seen) {
    const club = play.team!;
    const value = play.scoreValue ?? 0;
    if (team === club) {
      points += value;
      end = play.order;
      period = play.period;
      continue;
    }
    close();
    team = club;
    points = value;
    start = play.order;
    end = play.order;
    period = play.period;
  }
  close();
  return runs;
}

function playNames(play: LivePlay, name: string): boolean {
  return play.names.some((entry) => namesMatch(entry, name));
}

function shooterIs(play: LivePlay, name: string): boolean {
  const shooter = play.names[0]?.trim();
  return Boolean(shooter && namesMatch(shooter, name));
}

/** Field goals with a spot on the floor, up to the playhead. Free throws stay off. */
export function shotsAt(
  plays: readonly LivePlay[],
  order: number | null,
  view: ShotView = "both",
  playerName = "",
  clubs: ShotClubs | null = null,
  result: ShotResultView = "all",
): LiveShot[] {
  const head = playheadOrder(plays, order);
  return playsThrough(plays, order).flatMap((play) => {
    if (!isFieldGoal(play) || play.x === null || play.y === null) return [];
    if (view === "him" && !shooterIs(play, playerName)) return [];
    if (result === "makes" && !madeShot(play)) return [];
    if (result === "misses" && madeShot(play)) return [];
    if (view === "away" && clubs && play.team !== clubs.away) return [];
    if (view === "home" && clubs && play.team !== clubs.home) return [];
    return [
      {
        order: play.order,
        team: play.team,
        x: play.x,
        y: play.y,
        made: madeShot(play),
        three: isThree(play),
        current: play.order === head,
        names: play.names,
      },
    ];
  });
}

/** True when the selected player took a field goal with a spot, up to the playhead. */
export function playerHasShots(plays: readonly LivePlay[], order: number | null, playerName: string): boolean {
  return shotsAt(plays, order, "him", playerName).length > 0;
}

function foldSpot(x: number, y: number): { x: number; y: number } {
  if (y > 47) return { x: 50 - x, y: 94 - y };
  return { x, y };
}

function inPaint(x: number, y: number): boolean {
  return x >= 17 && x <= 33 && y >= 0 && y <= 19;
}

function isThreeSpot(x: number, y: number, three: boolean): boolean {
  if (three) return true;
  if (y <= 14 && (x <= 3 || x >= 47)) return true;
  const dx = x - 25;
  const dy = y - 5.25;
  return Math.hypot(dx, dy) >= 23.75;
}

function emptyZone(): LiveZoneCount {
  return { made: 0, attempted: 0 };
}

/** Paint, mid-range, and three-point counts for the shots on the chart. */
export function shotZones(shots: readonly LiveShot[]): LiveShotZones {
  const zones: LiveShotZones = { paint: emptyZone(), mid: emptyZone(), three: emptyZone() };
  for (const shot of shots) {
    const spot = foldSpot(shot.x, shot.y);
    const bucket = inPaint(spot.x, spot.y) ? zones.paint : isThreeSpot(spot.x, spot.y, shot.three) ? zones.three : zones.mid;
    bucket.attempted += 1;
    if (shot.made) bucket.made += 1;
  }
  return zones;
}

function clockSeconds(clock: string | null): number | null {
  if (!clock) return null;
  const trimmed = clock.trim();
  const parts = /^(\d+):(\d+(?:\.\d+)?)$/.exec(trimmed);
  if (parts) return Number(parts[1]) * 60 + Number(parts[2]);
  if (/^\d+(?:\.\d+)?$/.test(trimmed)) return Number(trimmed);
  return null;
}

function periodLength(period: number, kind: PeriodKind): number {
  if (kind === "halves") return period <= 2 ? 20 * 60 : 5 * 60;
  return period <= 4 ? 12 * 60 : 5 * 60;
}

/** Elapsed seconds at the start of each period that has begun by `through`. */
export function periodStarts(kind: PeriodKind, through: number): { elapsed: number; period: number; label: string }[] {
  const starts: { elapsed: number; period: number; label: string }[] = [];
  let elapsed = 0;
  for (let period = 1; period <= 12; period += 1) {
    if (elapsed > through) break;
    starts.push({ elapsed, period, label: periodLabel(period, kind) });
    elapsed += periodLength(period, kind);
  }
  return starts;
}

/** Seconds from tip. A missing clock falls back to the play order. */
export function elapsedAt(play: LivePlay, kind: PeriodKind = "quarters"): number {
  const left = clockSeconds(play.clock);
  if (left === null) return play.order;
  let elapsed = 0;
  for (let period = 1; period < play.period; period += 1) elapsed += periodLength(period, kind);
  return elapsed + Math.max(0, periodLength(play.period, kind) - left);
}

/**
 * Margin after each scoring play, from the tip through the playhead.
 * A scoring play with a missing score is left out.
 */
export function leadSeries(plays: readonly LivePlay[], order: number | null, kind: PeriodKind = "quarters"): LiveLeadPoint[] {
  const points: LiveLeadPoint[] = [{ order: 0, elapsed: 0, away: 0, home: 0, margin: 0 }];
  for (const play of playsThrough(plays, order)) {
    if (!play.scoring || play.awayScore === null || play.homeScore === null) continue;
    points.push({
      order: play.order,
      elapsed: elapsedAt(play, kind),
      away: play.awayScore,
      home: play.homeScore,
      margin: play.awayScore - play.homeScore,
    });
  }
  return points;
}

/** Who leads on this score, and the words for that margin. */
export function marginOf(score: LiveScore, away: string, home: string): LiveMargin {
  if (score.away === null || score.home === null) return { value: null, label: "—", leader: null };
  const value = score.away - score.home;
  if (value === 0) return { value: 0, label: "Tied", leader: null };
  if (value > 0) return { value, label: `${away} by ${value}`, leader: "away" };
  return { value, label: `${home} by ${-value}`, leader: "home" };
}

/** Who leads on the playhead, and the words for that margin. */
export function marginAt(plays: readonly LivePlay[], order: number | null, away: string, home: string): LiveMargin {
  return marginOf(scoreAt(plays, order), away, home);
}

/** The selected player's counting line, or null when he is not named on these plays. */
export function playerLine(
  plays: readonly LivePlay[],
  order: number | null,
  playerName: string,
  minutes: LiveMinutesInput | null = null,
): LiveBoxRow | null {
  const named = playsThrough(plays, order).some((play) => playNames(play, playerName));
  if (!named) return null;
  return boxScore(plays, order, minutes).find((row) => namesMatch(row.name, playerName)) ?? null;
}

/** The last scoring plays up to the playhead, newest first. */
export function lastScoring(plays: readonly LivePlay[], order: number | null, count = 5): LivePlay[] {
  return playsThrough(plays, order)
    .filter((play) => play.scoring && (play.scoreValue ?? 0) > 0)
    .slice(-count)
    .reverse();
}

/** The last plays of every kind up to the playhead, newest first. */
export function latestPlays(plays: readonly LivePlay[], order: number | null, count = 5): LivePlay[] {
  return playsThrough(plays, order).slice(-count).reverse();
}

/** Every play up to the playhead, newest first. */
export function playsToHead(plays: readonly LivePlay[], order: number | null): LivePlay[] {
  return [...playsThrough(plays, order)].reverse();
}

/** The last play of a period the playhead has reached. A later period stays null. */
export function periodEndOrder(plays: readonly LivePlay[], period: number, order: number | null): number | null {
  const seen = playsThrough(plays, order).filter((play) => play.period === period);
  return seen[seen.length - 1]?.order ?? null;
}

/** The scoring play before and after the playhead. */
export function adjacentScoring(plays: readonly LivePlay[], order: number | null): { prev: number | null; next: number | null } {
  const head = playheadOrder(plays, order);
  if (head === null) return { prev: null, next: null };
  const scoring = plays.filter((play) => play.scoring && (play.scoreValue ?? 0) > 0);
  const prev = [...scoring].reverse().find((play) => play.order < head)?.order ?? null;
  const next = scoring.find((play) => play.order > head)?.order ?? null;
  return { prev, next };
}

/** True when the play names the selected player. */
export function playNamesPlayer(play: LivePlay, playerName: string): boolean {
  return playNames(play, playerName);
}

function emptyTotals(team: string): LiveTeamTotals {
  return { team, pts: 0, fgm: 0, fga: 0, fg3m: 0, fg3a: 0, ftm: 0, fta: 0, reb: 0, oreb: 0, dreb: 0, ast: 0, stl: 0, blk: 0, tov: 0, pf: 0 };
}

function addPlay(row: LiveTeamTotals, play: LivePlay, away: string, home: string): void {
  if (play.scoring && play.team === row.team) row.pts = (row.pts ?? 0) + (play.scoreValue ?? 0);
  const steal = stealOf(play, away, home);
  if (steal?.team === row.team) row.stl = (row.stl ?? 0) + 1;
  const block = blockOf(play, away, home);
  if (block?.team === row.team) row.blk = (row.blk ?? 0) + 1;
  if (play.team !== row.team) return;
  if (isFieldGoal(play)) {
    row.fga = (row.fga ?? 0) + 1;
    if (madeShot(play)) row.fgm = (row.fgm ?? 0) + 1;
    if (isThree(play)) {
      row.fg3a = (row.fg3a ?? 0) + 1;
      if (madeShot(play)) row.fg3m = (row.fg3m ?? 0) + 1;
    }
  }
  if (isFreeThrow(play)) {
    row.fta = (row.fta ?? 0) + 1;
    if (madeShot(play)) row.ftm = (row.ftm ?? 0) + 1;
  }
  if (isRebound(play)) {
    row.reb = (row.reb ?? 0) + 1;
    if (isOffensiveRebound(play)) row.oreb = (row.oreb ?? 0) + 1;
    if (isDefensiveRebound(play)) row.dreb = (row.dreb ?? 0) + 1;
  }
  if (play.scoring && isFieldGoal(play) && play.names[1] && /assist/i.test(play.text)) row.ast = (row.ast ?? 0) + 1;
  if (isTurnover(play)) row.tov = (row.tov ?? 0) + 1;
  if (isFoul(play)) row.pf = (row.pf ?? 0) + 1;
}

/** Counting stats for both clubs, from the plays up to the playhead. */
export function teamTotals(plays: readonly LivePlay[], order: number | null, away: string, home: string): { away: LiveTeamTotals; home: LiveTeamTotals } {
  const awayRow = emptyTotals(away);
  const homeRow = emptyTotals(home);
  const seen = playsThrough(plays, order);
  if (seen.length === 0) {
    const blank = (team: string): LiveTeamTotals => ({
      team,
      pts: null,
      fgm: null,
      fga: null,
      fg3m: null,
      fg3a: null,
      ftm: null,
      fta: null,
      reb: null,
      oreb: null,
      dreb: null,
      ast: null,
      stl: null,
      blk: null,
      tov: null,
      pf: null,
    });
    return { away: blank(away), home: blank(home) };
  }
  for (const play of seen) {
    addPlay(awayRow, play, away, home);
    addPlay(homeRow, play, away, home);
  }
  const score = lastScore(seen);
  if (score.away !== null) awayRow.pts = score.away;
  if (score.home !== null) homeRow.pts = score.home;
  return { away: awayRow, home: homeRow };
}

function emptyBox(name: string, team: string | null): LiveBoxRow {
  return { name, team, pts: 0, fgm: 0, fga: 0, fg3m: 0, fg3a: 0, ftm: 0, fta: 0, reb: 0, ast: 0, tov: 0, stl: 0, blk: 0, min: null, plusMinus: null };
}

/** Higher means the play's name is more specifically this row. Last name alone is the weakest. */
function nameScore(who: string, rowName: string): number {
  if (!namesMatch(who, rowName)) return -1;
  const actorName = fold(who);
  const row = fold(rowName);
  if (actorName === row) return 5;
  if (actorName.startsWith(`${row} `) || row.startsWith(`${actorName} `)) return 4;
  const actorFirst = actorName.split(" ")[0] ?? "";
  const rowFirst = row.split(" ")[0] ?? "";
  if (actorFirst && rowFirst && actorFirst === rowFirst) return 3;
  const bare = (token: string) => token.replace(/\./g, "");
  const actorBare = bare(actorFirst);
  const rowBare = bare(rowFirst);
  if (actorBare && rowBare && (actorBare.length === 1 || rowBare.length === 1)) {
    const short = actorBare.length <= rowBare.length ? actorBare : rowBare;
    const long = short === actorBare ? rowBare : actorBare;
    if (long.startsWith(short)) return 2;
  }
  return 1;
}

function closestRow(rows: readonly LiveBoxRow[], who: string): LiveBoxRow | null {
  let best: LiveBoxRow | null = null;
  let score = -1;
  for (const row of rows) {
    const next = nameScore(who, row.name);
    if (next > score) {
      score = next;
      best = row;
    }
  }
  return best;
}

function boxAdd(row: LiveBoxRow, play: LivePlay, rows: readonly LiveBoxRow[], away: string, home: string): void {
  const who = actor(play);
  if (who && closestRow(rows, who) === row) {
    if (play.scoring) row.pts = (row.pts ?? 0) + (play.scoreValue ?? 0);
    if (isFieldGoal(play)) {
      row.fga = (row.fga ?? 0) + 1;
      if (madeShot(play)) row.fgm = (row.fgm ?? 0) + 1;
      if (isThree(play)) {
        row.fg3a = (row.fg3a ?? 0) + 1;
        if (madeShot(play)) row.fg3m = (row.fg3m ?? 0) + 1;
      }
    }
    if (isFreeThrow(play)) {
      row.fta = (row.fta ?? 0) + 1;
      if (madeShot(play)) row.ftm = (row.ftm ?? 0) + 1;
    }
    if (isRebound(play)) row.reb = (row.reb ?? 0) + 1;
    if (isTurnover(play)) row.tov = (row.tov ?? 0) + 1;
  }
  if (play.scoring && isFieldGoal(play) && play.names[1] && closestRow(rows, play.names[1]) === row && /assist/i.test(play.text)) {
    row.ast = (row.ast ?? 0) + 1;
  }
  const steal = stealOf(play, away, home);
  if (steal && closestRow(rows, steal.name) === row) row.stl = (row.stl ?? 0) + 1;
  const block = blockOf(play, away, home);
  if (block && closestRow(rows, block.name) === row) row.blk = (row.blk ?? 0) + 1;
}

/**
 * Each player named on the plays up to the playhead. Minutes come from the
 * substitutions when the starters were saved. His club is the club of the
 * first play he leads, since a jump ball or a foul names the other club's
 * player second.
 */
export function boxScore(plays: readonly LivePlay[], order: number | null, minutes: LiveMinutesInput | null = null): LiveBoxRow[] {
  const seen = playsThrough(plays, order);
  const rows = new Map<string, LiveBoxRow>();
  const led = new Set<string>();
  for (const play of seen) {
    for (const [index, name] of play.names.entries()) {
      const trimmed = name.trim();
      if (!trimmed) continue;
      const key = fold(trimmed);
      const row = rows.get(key);
      if (!row) rows.set(key, emptyBox(trimmed, play.team));
      else if (index === 0 && !led.has(key)) row.team = play.team;
      if (index === 0) led.add(key);
    }
  }
  const counted = minutes ? minutesAt(plays, order, minutes) : null;
  const margin = minutes ? plusMinusAt(plays, order, minutes) : null;
  const clubs = clubsOf(seen, minutes);
  const list = [...rows.values()];
  for (const row of list) {
    for (const play of seen) boxAdd(row, play, list, clubs.away, clubs.home);
    if (counted) row.min = minuteOf(counted, row.name);
    if (margin) row.plusMinus = minuteOf(margin, row.name);
  }
  if (counted && minutes?.rosters) {
    for (const [team, roster] of [
      [minutes.away, minutes.rosters.away],
      [minutes.home, minutes.rosters.home],
    ] as const) {
      for (const entry of roster) {
        if (!entry.starter || [...rows.values()].some((row) => namesMatch(row.name, entry.name))) continue;
        rows.set(fold(entry.name), {
          ...emptyBox(entry.name, team),
          pts: null,
          fgm: null,
          fga: null,
          fg3m: null,
          fg3a: null,
          ftm: null,
          fta: null,
          reb: null,
          ast: null,
          tov: null,
          stl: null,
          blk: null,
          min: minuteOf(counted, entry.name),
          plusMinus: null,
        });
      }
    }
  }
  return [...rows.values()].sort((a, b) => (b.pts ?? 0) - (a.pts ?? 0) || a.name.localeCompare(b.name));
}

function clubsOf(plays: readonly LivePlay[], minutes: LiveMinutesInput | null): { away: string; home: string } {
  if (minutes) return { away: minutes.away, home: minutes.home };
  const teams = [...new Set(plays.map((play) => play.team).filter((team): team is string => Boolean(team)))];
  return { away: teams[0] ?? "", home: teams[1] ?? "" };
}

function minuteOf(counted: Map<string, number | null>, name: string): number | null {
  const key = fold(name);
  if (counted.has(key)) return counted.get(key) ?? null;
  for (const [saved, value] of counted) {
    if (namesMatch(saved, name)) return value;
  }
  return null;
}

/** What minutesAt needs: the saved starters, both clubs, and whether periods are quarters or halves. */
export interface LiveMinutesInput {
  rosters: LiveRosters | null;
  away: string;
  home: string;
  kind?: PeriodKind;
}

function tenth(seconds: number): number {
  return Math.round((seconds / 60) * 10) / 10;
}

function clockedElapsed(play: LivePlay, kind: PeriodKind): number | null {
  if (!play.clock || clockSeconds(play.clock) === null) return null;
  return elapsedAt(play, kind);
}

/**
 * Who is on the floor, play by play. Starters begin at the tip. An unpaired
 * college substitution marks that player unknown from then on.
 * `onPlay` runs after the clock has moved and the substitution, if any, is applied.
 */
function walkFloor(
  plays: readonly LivePlay[],
  order: number | null,
  input: LiveMinutesInput,
  onPlay: (play: LivePlay, floor: ReadonlyMap<string, string>, unknown: ReadonlySet<string>) => void,
): { seconds: Map<string, number>; unknown: Set<string> } | null {
  if (!input.rosters) return null;
  const kind = input.kind ?? "quarters";
  const onFloor = new Map<string, string>();
  const seconds = new Map<string, number>();
  const unknown = new Set<string>();
  const canon = new Map<string, string>();
  const keyOf = (name: string) => {
    const folded = fold(name);
    if (!folded) return "";
    const known = canon.get(folded);
    if (known) return known;
    for (const [saved, target] of canon) {
      if (namesMatch(saved, name)) {
        canon.set(folded, target);
        return target;
      }
    }
    canon.set(folded, folded);
    return folded;
  };
  const start = (name: string, team: string) => {
    const key = keyOf(name);
    if (!key) return;
    onFloor.set(key, team);
    if (!seconds.has(key)) seconds.set(key, 0);
  };
  for (const entry of input.rosters.away) keyOf(entry.name);
  for (const entry of input.rosters.home) keyOf(entry.name);
  for (const entry of input.rosters.away) if (entry.starter) start(entry.name, input.away);
  for (const entry of input.rosters.home) if (entry.starter) start(entry.name, input.home);

  let last = 0;
  const seen = playsThrough(plays, order);
  const pending = new Map<string, { name: string; clock: string | null; period: number }[]>();

  const credit = (until: number) => {
    const delta = until - last;
    if (delta <= 0) return;
    for (const key of onFloor.keys()) {
      if (unknown.has(key)) continue;
      seconds.set(key, (seconds.get(key) ?? 0) + delta);
    }
    last = until;
  };

  const markUnknown = (name: string) => {
    const key = keyOf(name);
    if (key) unknown.add(key);
  };
  const leave = (name: string) => {
    onFloor.delete(keyOf(name));
  };
  const enter = (name: string, team: string) => {
    start(name, team);
  };
  const flush = (team: string, clock: string | null, period: number) => {
    const waiting = pending.get(team) ?? [];
    const keep = waiting.filter((row) => row.clock === clock && row.period === period);
    for (const row of waiting) {
      if (row.clock !== clock || row.period !== period) markUnknown(row.name);
    }
    pending.set(team, keep);
  };

  for (const play of seen) {
    const at = clockedElapsed(play, kind);
    if (at !== null) credit(at);
    if (play.team) flush(play.team, play.clock, play.period);
    if (play.type === "Substitution" && play.team) {
      const incoming = play.names[0]?.trim() ?? "";
      const outgoing = play.names[1]?.trim() ?? "";
      if (incoming && outgoing) {
        leave(outgoing);
        enter(incoming, play.team);
      } else if (incoming && /subbing out/i.test(play.text)) {
        leave(incoming);
        const waiting = pending.get(play.team) ?? [];
        waiting.push({ name: incoming, clock: play.clock, period: play.period });
        pending.set(play.team, waiting);
      } else if (incoming && /subbing in/i.test(play.text)) {
        const waiting = pending.get(play.team) ?? [];
        const paired = waiting.shift();
        pending.set(play.team, waiting);
        if (!paired) markUnknown(incoming);
        enter(incoming, play.team);
      }
    }
    onPlay(play, onFloor, unknown);
  }
  for (const waiting of pending.values()) {
    for (const row of waiting) markUnknown(row.name);
  }
  return { seconds, unknown };
}

/**
 * Minutes each player has been on the floor, as of the playhead.
 * Starters begin at the tip. A play with no clock adds no time.
 * Null when no starters were saved. An unpaired college substitution
 * leaves that player's minutes null from then on.
 */
export function minutesAt(plays: readonly LivePlay[], order: number | null, input: LiveMinutesInput): Map<string, number | null> {
  const counted = new Map<string, number | null>();
  const walked = walkFloor(plays, order, input, () => {});
  if (!walked) return counted;
  for (const [key, value] of walked.seconds) counted.set(key, walked.unknown.has(key) ? null : tenth(value));
  for (const key of walked.unknown) if (!counted.has(key)) counted.set(key, null);
  return counted;
}

/**
 * The margin while each player was on the floor, as of the playhead.
 * A scoring play adds its points to everyone on the scoring club and takes them
 * off everyone on the other club. Empty when no starters were saved.
 * Null for a player whose floor time is unknown.
 */
export function plusMinusAt(plays: readonly LivePlay[], order: number | null, input: LiveMinutesInput): Map<string, number | null> {
  const margin = new Map<string, number>();
  const walked = walkFloor(plays, order, input, (play, floor, unknown) => {
    if (!play.scoring || !play.team || play.scoreValue === null || play.scoreValue === 0) return;
    for (const [key, team] of floor) {
      if (unknown.has(key)) continue;
      const delta = team === play.team ? play.scoreValue : -play.scoreValue;
      margin.set(key, (margin.get(key) ?? 0) + delta);
    }
  });
  if (!walked) return new Map();
  const counted = new Map<string, number | null>();
  for (const key of walked.seconds.keys()) counted.set(key, walked.unknown.has(key) ? null : (margin.get(key) ?? 0));
  for (const key of walked.unknown) if (!counted.has(key)) counted.set(key, null);
  return counted;
}

/** True when the playhead is the last play, so the card can say Final. */
export function isFinalHead(plays: readonly LivePlay[], order: number | null): boolean {
  const head = playheadOrder(plays, order);
  return head !== null && head === plays[plays.length - 1]?.order;
}

/** Final only when the game is not live and the playhead is the last play. A missing status is finished. */
export function gameCardFinal(status: MockupLive["status"], plays: readonly LivePlay[], order: number | null): boolean {
  return status !== "live" && isFinalHead(plays, order);
}

export interface MockupLiveGame {
  date: string;
  away: Team;
  home: Team;
}

/** One of the five players and the saved tape for his club's latest final. */
export interface MockupLive {
  playerId: string;
  playerName: string;
  teamAbbr: string;
  game: MockupLiveGame | null;
  /** Live while the game is on. Missing or `"final"` means the tape is finished. */
  status?: "live" | "final";
  /** Null when the club has a final whose plays were not saved. */
  plays: LivePlay[] | null;
  missing: "no-game" | "no-plays" | null;
  /** NBA quarters, or college halves. */
  periods: PeriodKind;
  /** False when the saved tape has no court spots. */
  spotsSaved: boolean;
  /** Both clubs' saved lineups for the game, which name the starters. Null when none was saved. */
  rosters: LiveRosters | null;
  /** Each saved lineup name and his headshot key. Empty when none was saved, and for college. */
  headshots: readonly { name: string; headshotKey: string | null }[];
  /** The saved game clock. Absent when the feed has not named one. */
  clock?: { period: number; clock: string; status: string; sampledAt: number } | null;
  /** The saved scoreboard. A live card uses this while the playhead is on the latest play. */
  score?: LiveScore | null;
}
