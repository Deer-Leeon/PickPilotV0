"use client";

import Link from "next/link";
import { TeamLogo } from "@/components/media/TeamLogo";
import { TeamWash } from "@/components/media/TeamWash";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import type { InjuryReportEntry, InjuryStatus, Team } from "@/data/types";
import { shortName } from "@/lib/format";
import { routes } from "@/lib/routes";
import { useStampStudio } from "../studioParams";
import { byAvailability, injuryReason, INJURY_STATUS_LABELS } from "@/lib/research/availability";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { readBoost } from "@/lib/research/studio/boostMatch";

const STATUS_TONE: Record<InjuryStatus, BadgeTone> = {
  OUT: "bad",
  DOUBTFUL: "bad",
  QUESTIONABLE: "warn",
  PROBABLE: "good",
};

/** One team's injury report: who, the short reason, and whether he plays. */
export function StudioInjuryImpact({
  league,
  date,
  team,
  injuries,
  players,
}: {
  league: string;
  date?: string;
  team: Team;
  injuries: readonly InjuryReportEntry[];
  players: readonly { id: string; name: string }[];
}) {
  const names = players.map((player) => player.name);
  const listed = byAvailability(injuries);
  const stamp = useStampStudio();
  return (
    <div className="rounded-lg bg-card p-4">
      <div className="relative z-0 flex items-center gap-2.5">
        <TeamWash color={team.color} />
        <TeamLogo team={team} className="size-7!" />
        <div className="min-w-0">
          <p className="text-name font-semibold text-fg">{team.nickname}</p>
          <p className={listed.length === 0 ? "text-label text-fg-muted" : "text-label font-medium text-fg"}>{injuryCount(listed.length)}</p>
        </div>
      </div>
      {listed.length === 0 ? null : (
        <ul className="mt-3 space-y-2 max-sm:space-y-3">
          {listed.map((entry) => {
            const reading = entry.impactNote ? readBoost(entry.impactNote, names) : null;
            const beneficiary = reading?.name ? players.find((player) => player.name === reading.name) : null;
            return (
              <li key={entry.id} {...flashKey(standOutTargets.injury(entry.id))} className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="wrap-break-word text-body font-medium text-fg">{shortName(entry.playerName)}</p>
                  <p className="mt-0.5 wrap-break-word text-label text-fg-muted">{injuryReason(entry.injury)}</p>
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
                </div>
                <Badge tone={STATUS_TONE[entry.status]}>{INJURY_STATUS_LABELS[entry.status]}</Badge>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** How many players are on this team's injury report. */
function injuryCount(count: number): string {
  if (count === 0) return "No players injured";
  if (count === 1) return "1 player injured";
  return `${count} players injured`;
}
