import type { InjuryReportEntry, InjuryStatus } from "@/data/types";
import { lastName } from "@/lib/format";
import { injuryReason, INJURY_STATUS_LABELS } from "@/lib/research/availability";
import type { StandOut, StandOutTone } from "./standOut";
import { standOutTargets } from "./targets";

/**
 * Out and doubtful are bad news, probable is good news. Questionable could go
 * either way, so it is not called out.
 */
const STATUS_TONES: Record<InjuryStatus, StandOutTone | null> = {
  OUT: "bad",
  DOUBTFUL: "bad",
  QUESTIONABLE: null,
  PROBABLE: "good",
};

/** A status that rules a player out is the figure itself. Probable is spelled out in the text instead. */
const STATUS_FIGURES: Record<InjuryStatus, string | null> = {
  OUT: "OUT",
  DOUBTFUL: "DOUBT",
  QUESTIONABLE: null,
  PROBABLE: null,
};

/** The player's row on an injury report, otherwise their team. */
function injuryTargets(entry: InjuryReportEntry): string[] {
  return [standOutTargets.injury(entry.id), standOutTargets.team(entry.teamId)];
}

/** A player's status as a stand-out, or null when the status says nothing either way. */
export function availabilityStandOut(entry: InjuryReportEntry, teamAbbr: string, href: string | null): StandOut | null {
  const tone = STATUS_TONES[entry.status];
  if (!tone) return null;
  const figure = STATUS_FIGURES[entry.status];
  return {
    id: entry.id,
    tone,
    subject: entry.playerName,
    figure,
    text: figure ? `${teamAbbr} · ${injuryReason(entry.injury)}` : `${INJURY_STATUS_LABELS[entry.status]} for ${teamAbbr} · ${injuryReason(entry.injury)}`,
    href,
    targets: injuryTargets(entry),
  };
}

/** The feed's note on who gains from an absence. It names who benefits, so it is good news. */
export function impactStandOut(entry: InjuryReportEntry, href: string | null): StandOut | null {
  if (!entry.impactNote || STATUS_TONES[entry.status] !== "bad") return null;
  return {
    id: `${entry.id}:impact`,
    tone: "good",
    subject: `Without ${lastName(entry.playerName)}`,
    // The note is the feed's own sentence, so there is no single figure to lift out of it.
    figure: null,
    text: entry.impactNote,
    href,
    targets: injuryTargets(entry),
  };
}
