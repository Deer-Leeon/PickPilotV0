"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import type { InjuryReportEntry } from "@/data/types";
import { shortName } from "@/lib/format";
import { routes } from "@/lib/routes";
import { formatInjuryAverages, injuryReason, INJURY_STATUS_LABELS } from "@/lib/research/availability";
import { readBoost } from "@/lib/research/studio/boostMatch";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { formatWithout } from "@/lib/research/teammateWithout";
import { useStampStudio } from "../../studioParams";
import { STATUS_TONE } from "./statusTone";

/**
 * One player on the report: who, the short reason, his minutes and points per game,
 * the teammate a sourced note says he lifts, and how the club's leading scorer has
 * done without him.
 */
export function InjuryRow({
  league,
  date,
  entry,
  season,
  players,
}: {
  league: string;
  date?: string;
  entry: InjuryReportEntry;
  /** The season on screen, so averages from last season say so. */
  season: number;
  players: readonly { id: string; name: string }[];
}) {
  const stamp = useStampStudio();
  const reading = entry.impactNote ? readBoost(entry.impactNote, players.map((player) => player.name)) : null;
  const beneficiary = reading?.name ? players.find((player) => player.name === reading.name) : null;
  const averages = formatInjuryAverages(entry, season);
  return (
    <li {...flashKey(standOutTargets.injury(entry.id))} className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="wrap-break-word text-body font-medium text-fg">{shortName(entry.playerName)}</p>
        <p className="mt-0.5 wrap-break-word text-label text-fg-muted">{injuryReason(entry.injury)}</p>
        {averages ? <p className="mt-0.5 text-label tabular-nums text-fg-muted">{averages}</p> : null}
        {reading?.arrow && beneficiary ? (
          <Link
            href={stamp(routes.studioPlayers(league, beneficiary.id, date))}
            className="mt-1 inline-flex rounded-full bg-good/15 px-2.5 py-0.5 text-label font-medium whitespace-nowrap text-good-fg hover:bg-good/25 max-sm:tap-target max-sm:py-1.5"
          >
            {reading.arrow}
          </Link>
        ) : entry.impactNote ? (
          <p className="mt-1 text-label text-good-fg">{reading?.arrow ?? entry.impactNote}</p>
        ) : null}
        {entry.withoutHim ? <p className="mt-1 wrap-break-word text-label tabular-nums text-fg-soft">{formatWithout(entry.withoutHim)}</p> : null}
      </div>
      <Badge tone={STATUS_TONE[entry.status]}>{INJURY_STATUS_LABELS[entry.status]}</Badge>
    </li>
  );
}
