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
  const played = minutesPerGame(rows, season);
  if (played !== null) return played;
  if (season === DEFAULT_SEASON) return minutesPerGame(rows, PRIOR_SEASON);
  return null;
}

/**
 * Ruled-out players, most minutes first. A player with no games is last.
 * A tie keeps the report's order. Anyone who may still play is left out.
 */
export function rankRuledOut(entries: readonly InjuryReportEntry[]): InjuryReportEntry[] {
  return ruledOut(entries)
    .map((entry, index) => ({ entry, index }))
    .sort((a, b) => {
      if (a.entry.minutes === b.entry.minutes) return a.index - b.index;
      if (a.entry.minutes === null) return 1;
      if (b.entry.minutes === null) return -1;
      return b.entry.minutes - a.entry.minutes;
    })
    .map(({ entry }) => entry);
}

/** The official report line, up to the date and the game it was filed for. */
const REPORT_LINE = /^(.*?)\s*\(\d{4}-\d{2}-\d{2},\s*[A-Za-z]{2,3}@[A-Za-z]{2,3}\)/;

/** Labels that name where he is, not an injury. Shown in a few words. */
const SHORT_REASONS: Readonly<Record<string, string>> = {
  "G League - Two-Way": "Two-way",
  "G League - On Assignment": "On assignment",
  "Not With Team": "Not with the team",
  "Return to Competition Reconditioning": "Reconditioning",
};

/**
 * A diagnosis buried in a write-up that has no official line.
 * A bare "surgery" is not enough: it has to name the injury.
 */
const AILMENT =
  /\b(plantar plate tear|ac joint sprain|(?:torn|broken|fractured) (?:right |left )?[a-z0-9]+(?: [a-z]+){0,3}|(?:moderate-grade )?(?:left |right |lower |upper )?[a-z]+ (?:sprain|strain|tear|fracture|soreness|bursitis|impingement)|(?:left |right |lower |upper )[a-z]+ (?:surgery))\b/i;

/**
 * The few words a row needs: the official reason, or a diagnosis from a write-up.
 * The date, the game and the rest of the write-up stay off the screen.
 */
export function injuryReason(description: string): string {
  const text = description.trim();
  if (!text) return "";
  const dated = text.match(REPORT_LINE);
  if (dated?.[1]) {
    const line = dated[1].replace(/^Injury\/Illness\s*-\s*/i, "").trim();
    return SHORT_REASONS[line] ?? line;
  }
  return proseReason(text);
}

function proseReason(description: string): string {
  const diagnosed = description.match(/diagnosed with (?:a |an )?([^.,]+)/i);
  const fromDiagnosis = phrase(diagnosed?.[1]);
  if (fromDiagnosis) return fromDiagnosis;
  const ailment = description.match(AILMENT);
  const fromAilment = phrase(ailment?.[1]);
  if (fromAilment) return fromAilment;
  const part = description.match(/^[A-Za-z][A-Za-z'.-]*(?:\s+[A-Za-z][A-Za-z'.-]*)?\s+\(([A-Za-z][^)]{0,24})\)/);
  const fromPart = phrase(part?.[1]);
  if (fromPart) return fromPart;
  const clause = description.split(/[.,]/)[0]?.trim();
  return phrase(clause) ?? "";
}

/** A readable phrase, without the place in the body or the clause that follows it. */
function phrase(value: string | undefined): string | null {
  if (!value) return null;
  const cut = value
    .replace(/\s+in (?:his|her|their)\b.*$/i, "")
    .replace(/\s+that\b.*$/i, "")
    .replace(/\s+and\b.*$/i, "")
    .trim();
  if (!cut || /^(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i.test(cut) || /\bgame\b/i.test(cut)) return null;
  return cut.charAt(0).toUpperCase() + cut.slice(1);
}

/** Each status in words, as a reader would say it. */
export const INJURY_STATUS_LABELS: Record<InjuryStatus, string> = {
  OUT: "Out",
  DOUBTFUL: "Doubtful",
  QUESTIONABLE: "Questionable",
  PROBABLE: "Probable",
};

const LEAST_LIKELY_TO_PLAY: readonly InjuryStatus[] = ["OUT", "DOUBTFUL", "QUESTIONABLE", "PROBABLE"];

/** A report with the players ruled out first, then the least likely to play. Report order holds within a status. */
export function byAvailability(entries: readonly InjuryReportEntry[]): InjuryReportEntry[] {
  return [...entries].sort((a, b) => LEAST_LIKELY_TO_PLAY.indexOf(a.status) - LEAST_LIKELY_TO_PLAY.indexOf(b.status));
}
