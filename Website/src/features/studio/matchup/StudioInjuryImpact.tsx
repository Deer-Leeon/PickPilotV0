"use client";

import Link from "next/link";
import type { InjuryReportEntry } from "@/data/types";
import { shortName } from "@/lib/format";
import { routes } from "@/lib/routes";
import { INJURY_STATUS_LABELS } from "@/lib/research/availability";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { readBoost } from "@/lib/research/studio/boostMatch";
import { fieldLabel } from "../shared/styles";

/** One team's injury report, with the teammate each absence lifts when the note names one. */
export function StudioInjuryImpact({
  league,
  date,
  teamName,
  injuries,
  players,
}: {
  league: string;
  date?: string;
  teamName: string;
  injuries: readonly InjuryReportEntry[];
  players: readonly { id: string; name: string }[];
}) {
  if (injuries.length === 0) return null;
  const names = players.map((player) => player.name);
  return (
    <div>
      <p className={fieldLabel}>{teamName}</p>
      <ul className="mt-2 space-y-3">
        {injuries.map((entry) => {
          const reading = entry.impactNote ? readBoost(entry.impactNote, names) : null;
          const beneficiary = reading?.name ? players.find((player) => player.name === reading.name) : null;
          return (
            <li key={entry.id} {...flashKey(standOutTargets.injury(entry.id))} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <p className="min-w-0 text-body text-fg-soft">
                <span className="font-medium text-fg">{shortName(entry.playerName)}</span> · {INJURY_STATUS_LABELS[entry.status]} ·{" "}
                <span className="text-fg-muted">{entry.injury}</span>
              </p>
              {reading?.arrow && beneficiary ? (
                <Link
                  href={routes.studioPlayers(league, beneficiary.id, date)}
                  className="shrink-0 rounded-full bg-good/15 px-2.5 py-0.5 text-label font-medium whitespace-nowrap text-good-fg hover:bg-good/25"
                >
                  {reading.arrow}
                </Link>
              ) : entry.impactNote ? (
                <p className="shrink-0 text-label text-good-fg">{reading?.arrow ?? entry.impactNote}</p>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
