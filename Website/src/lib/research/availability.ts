import type { InjuryReportEntry, InjuryStatus } from "@/data/types";
import { DEFAULT_SEASON, PRIOR_SEASON } from "@/lib/season";

/** The players ruled out of tonight's game. Doubtful and questionable players may still play. */
export function ruledOut(entries: readonly InjuryReportEntry[]): InjuryReportEntry[] {
  return entries.filter((entry) => entry.status === "OUT");
}

/** Average minutes in one season. A game he did not play is left out, and no games is null. */
export function minutesPerGame(rows: readonly { season: number; min: number | null }[], season: number): number | null {
  let games = 0;
  let total = 0;
  for (const row of rows) {
    if (row.season !== season || row.min === null || row.min <= 0) continue;
    games += 1;
    total += row.min;
  }
  return games === 0 ? null : total / games;
}

/**
 * Minutes per game in the season on screen.
 * This season when he has played it. Last season only when he has not, and only for 2026-27.
 * A season he has not played, and no earlier season to use, is null.
 */
export function absenceMinutes(rows: readonly { season: number; min: number | null }[], season: number): number | null {
  const shown = absenceSeason(rows, season);
  return shown === null ? null : minutesPerGame(rows, shown);
}

/** The season his averages come from: the one on screen when he has played it, else last season for 2026-27. */
function absenceSeason(rows: readonly { season: number; min: number | null }[], season: number): number | null {
  if (minutesPerGame(rows, season) !== null) return season;
  if (season === DEFAULT_SEASON && minutesPerGame(rows, PRIOR_SEASON) !== null) return PRIOR_SEASON;
  return null;
}

/** Minutes and points per game for a player on the injury report, both from the same season. */
export interface AbsenceAverages {
  season: number;
  games: number;
  minutes: number;
  points: number;
}

/** His minutes and points per game, by the same season rule as `absenceMinutes`. A game he did not play is left out. */
export function absenceAverages(rows: readonly { season: number; min: number | null; pts: number }[], season: number): AbsenceAverages | null {
  const shown = absenceSeason(rows, season);
  if (shown === null) return null;
  let games = 0;
  let minutes = 0;
  let points = 0;
  for (const row of rows) {
    if (row.season !== shown || row.min === null || row.min <= 0) continue;
    games += 1;
    minutes += row.min;
    points += row.pts;
  }
  return { season: shown, games, minutes: minutes / games, points: points / games };
}

/** "31.2 min · 20.1 pts", with "· last season" when that is where they come from. Null when he has no games to average. */
export function formatInjuryAverages(entry: Pick<InjuryReportEntry, "minutes" | "points" | "averagesSeason">, season: number): string | null {
  if (entry.minutes === null || entry.points === null || entry.averagesSeason === null) return null;
  const line = `${entry.minutes.toFixed(1)} min · ${entry.points.toFixed(1)} pts`;
  return entry.averagesSeason === season ? line : `${line} · last season`;
}

/** How many players an injury report shows before the rest fold under "Show more". */
export const INJURY_ROWS_SHOWN = 3;

/** Most minutes per game first. A player with no games is last. A tie keeps the order it was given. */
export function byMinutes<T extends Pick<InjuryReportEntry, "minutes">>(entries: readonly T[]): T[] {
  return entries
    .map((entry, index) => ({ entry, index }))
    .sort((a, b) => {
      if (a.entry.minutes === b.entry.minutes) return a.index - b.index;
      if (a.entry.minutes === null) return 1;
      if (b.entry.minutes === null) return -1;
      return b.entry.minutes - a.entry.minutes;
    })
    .map(({ entry }) => entry);
}

/**
 * Ruled-out players, most minutes first. A player with no games is last.
 * A tie keeps the report's order. Anyone who may still play is left out.
 */
export function rankRuledOut(entries: readonly InjuryReportEntry[]): InjuryReportEntry[] {
  return byMinutes(ruledOut(entries));
}

/** The official report line, up to the date and the game it was filed for. */
const REPORT_LINE = /^(.*?)\s*\((\d{4}-\d{2}-\d{2}),\s*[A-Za-z]{2,3}@[A-Za-z]{2,3}\)/;

/** The date of the game an official report line was filed for. Null for a write-up that names none. */
export function reportDate(description: string): string | null {
  return description.trim().match(REPORT_LINE)?.[2] ?? null;
}

/** Labels that name where he is, not an injury. Shown in a few words. */
const SHORT_REASONS: Readonly<Record<string, string>> = {
  "G League - Two-Way": "Two-way",
  "G League - On Assignment": "On assignment",
  "Not With Team": "Not with the team",
  "Return to Competition Reconditioning": "Reconditioning",
};

/** Whether the official line puts him in the G League, on a two-way deal or on assignment. A write-up that mentions it does not count. */
export function isGLeague(description: string): boolean {
  const line = description.trim().match(REPORT_LINE)?.[1];
  return line !== undefined && /^G[ -]?League\b/i.test(line);
}

/**
 * A diagnosis buried in a write-up that has no official line.
 * A bare "surgery" is not enough: it has to name the injury.
 */
const AILMENT =
  /\b(plantar plate tear|ac joint sprain|(?:torn|broken|fractured) (?:right |left )?[a-z0-9]+(?: [a-z]+){0,3}|(?:moderate-grade )?(?:left |right |lower |upper )?[a-z]+ (?:sprain|strain|tear|fracture|soreness|bursitis|impingement)|(?:left |right |lower |upper )[a-z]+ (?:surgery))\b/i;

const SIDE = "(?:(?:left|right|lower|upper)[ -])?";
const PART =
  "(?:achilles|ankle|knee|hamstring|calf|foot|heel|toe|hip|groin|back|shoulder|elbow|wrist|hand|thumb|finger|quad|quadriceps?|thigh|adductor|oblique|abdomen|abdominal|neck|rib|ribs|shin|tibia|fibula|metatarsal|patellar|rotator cuff|labrum|meniscus|acl|mcl|pcl|lumbar spine|lower[ -]back|low back|it band)";

/** Other ways a write-up names a diagnosis. Read when `AILMENT` finds none. */
const OTHER_AILMENT = new RegExp(
  `\\b((?:sprained|strained|ruptured|hyperextended|dislocated|bruised|tweaked) ${SIDE}${PART}(?: tendon)?|${SIDE}${PART}(?: tendon)? (?:hyperextension|tendinitis|tendinopathy|tendonitis|inflammation|contusion|bruise|tightness|spasms?|stress reaction|swelling|dislocation|rupture|bone bruise)|plantar fasciitis|concussion(?: protocol)?)\\b`,
  "i",
);

/** The vaguest wording, read only when nothing nearer the start names the body part. */
const VAGUE_AILMENT = new RegExp(`\\b(${SIDE}${PART} injury(?: management)?)\\b`, "i");
const SIDED_PART = new RegExp(`\\b(?:his|her|their) ((?:left|right|lower)[ -]${PART})\\b`, "i");

const NAME = "[A-Z][A-Za-z'.-]*";
const NOTED = "\\(([A-Za-z][^)]{0,44})\\)";
/** "Duren (right hamstring injury management) is out". */
const LEADING_NOTE = new RegExp(`^${NAME}(?:\\s+${NAME})?\\s+${NOTED}`);
/** "The Hawks announced Tuesday that McCollum (calf) ...". Only the first sentence, where it is about him. */
const LATER_NOTE = new RegExp(`\\b${NAME}\\s+${NOTED}`);

/**
 * The few words a row needs: the official reason, or a diagnosis from a write-up.
 * The date, the game and the rest of the write-up stay off the screen.
 */
export function injuryReason(description: string): string {
  const text = description.trim();
  if (!text) return "";
  return namedReason(text) ?? phrase(text.split(/[.,]/)[0]?.trim(), false) ?? "";
}

/** `injuryReason` without the fallback to a write-up's opening words. Null when it names no reason. */
export function shortInjuryReason(description: string): string | null {
  const text = description.trim();
  if (!text) return null;
  const named = namedReason(text);
  if (named !== null) return named;
  // A bare label such as "Knee" or "Personal reasons" is a reason already.
  const label = text.replace(/\.$/, "");
  return label.length <= 30 && !/[.,;]/.test(label) && label.split(/\s+/).length <= 4 && !/\b(?:is|was|will|has|said|are|won't)\b/i.test(label) ? phrase(label) : null;
}

function namedReason(text: string): string | null {
  const dated = text.match(REPORT_LINE);
  if (dated?.[1]) {
    const line = dated[1].replace(/^Injury\/Illness\s*-\s*/i, "").trim();
    return SHORT_REASONS[line] ?? line;
  }
  return proseReason(text);
}

function proseReason(description: string): string | null {
  const opening = description.split(/(?<!\b(?:[A-Z][a-z]{2}|Jr|Sr|St))\.\s/)[0] ?? description;
  const found = [
    () => description.match(/diagnosed with (?:a |an )?([^.,]+)/i),
    () => description.match(AILMENT),
    () => description.match(OTHER_AILMENT),
    () => description.match(LEADING_NOTE),
    () => opening.match(LATER_NOTE),
    () => description.match(VAGUE_AILMENT),
    () => opening.match(SIDED_PART),
  ];
  for (const read of found) {
    const reason = phrase(read()?.[1]);
    if (reason) return reason;
  }
  return null;
}

const WEEKDAY = "(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)";
const TRAILING_TIME = new RegExp(`\\s+(?:(?:on|last|this|early|late)\\s+)?(?:${WEEKDAY}|yesterday|today|overnight|earlier|during|after|before|while|following|against|according|since|last|this|over|from|for|to|with|which|who|he|suffered|sustained)\\b.*$`, "i");

/** A readable phrase, without the place in the body, the day or the clause that follows it. */
function phrase(value: string | undefined, named = true): string | null {
  if (!value) return null;
  const cut = value
    .replace(/\s+in (?:his|her|their)\b.*$/i, "")
    .replace(/\s+that\b.*$/i, "")
    .replace(/\s+and\b.*$/i, "")
    .trim();
  if (!cut || new RegExp(`^${WEEKDAY}\\b`, "i").test(cut) || /\bgame\b/i.test(cut)) return null;
  const short = (named && cut.replace(TRAILING_TIME, "").trim()) || cut;
  return short.charAt(0).toUpperCase() + short.slice(1);
}

/** Each status in words, as a reader would say it. */
export const INJURY_STATUS_LABELS: Record<InjuryStatus, string> = {
  OUT: "Out",
  DOUBTFUL: "Doubtful",
  QUESTIONABLE: "Questionable",
  PROBABLE: "Probable",
};

/** A starter's standing on tonight's report. Active means the report does not name him. */
export type StarterStatus = InjuryStatus | "ACTIVE";

/** Each starter status in words. */
export const STARTER_STATUS_LABELS: Record<StarterStatus, string> = { ...INJURY_STATUS_LABELS, ACTIVE: "Active" };

/** His status on the report, matched by player id. Active when the report does not list him. */
export function starterStatus(playerId: string, injuries: readonly InjuryReportEntry[]): StarterStatus {
  return injuries.find((entry) => entry.playerId === playerId)?.status ?? "ACTIVE";
}

const LEAST_LIKELY_TO_PLAY: readonly InjuryStatus[] = ["OUT", "DOUBTFUL", "QUESTIONABLE", "PROBABLE"];

/** A report with the players ruled out first, then the least likely to play. Report order holds within a status. */
export function byAvailability(entries: readonly InjuryReportEntry[]): InjuryReportEntry[] {
  return [...entries].sort((a, b) => LEAST_LIKELY_TO_PLAY.indexOf(a.status) - LEAST_LIKELY_TO_PLAY.indexOf(b.status));
}
