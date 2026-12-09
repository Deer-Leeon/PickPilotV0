"use client";

import Link from "next/link";
import { TeamLogo } from "@/components/media/TeamLogo";
import type { InjuryReportEntry, Team } from "@/data/types";
import { shortName } from "@/lib/format";
import { routes } from "@/lib/routes";
import { byAvailability, INJURY_STATUS_LABELS } from "@/lib/research/availability";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { readBoost } from "@/lib/research/studio/boostMatch";
import { teamAccent } from "../shared/teamAccent";

/** One team's injury report, with the teammate each absence lifts when the note names one. */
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
  const accent = teamAccent(team);
  const listed = byAvailability(injuries);
  return (
    <div className="rounded-lg bg-card p-4">
      <div className="flex items-center gap-2.5">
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
              <li key={entry.id} {...flashKey(standOutTargets.injury(entry.id))} className="flex items-stretch gap-3">
                <span aria-hidden="true" className="w-1 shrink-0 rounded-full" style={{ background: accent }} />
                <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3 gap-y-1 max-sm:gap-y-2">
                  <p className="min-w-0 text-body text-fg-soft">
                    <span className="font-medium text-fg">{shortName(entry.playerName)}</span> · {INJURY_STATUS_LABELS[entry.status]} ·{" "}
                    <span className="text-fg-muted">{entry.injury}</span>
                  </p>
                  {reading?.arrow && beneficiary ? (
                    <Link
                      href={routes.studioPlayers(league, beneficiary.id, date)}
                      className="shrink-0 rounded-full bg-good/15 px-2.5 py-0.5 text-label font-medium whitespace-nowrap text-good-fg hover:bg-good/25 max-sm:tap-target max-sm:py-1.5"
                    >
                      {reading.arrow}
                    </Link>
                  ) : entry.impactNote ? (
                    <p className="shrink-0 text-label text-good-fg">{reading?.arrow ?? entry.impactNote}</p>
                  ) : null}
                </div>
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
