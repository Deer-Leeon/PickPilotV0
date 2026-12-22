"use client";

import { useCallback, useId, useMemo, useState } from "react";
import { TeamLogo } from "@/components/media/TeamLogo";
import { TeamWash } from "@/components/media/TeamWash";
import { ShowMoreButton } from "@/components/ui/ShowMoreButton";
import type { InjuryReportEntry, Team } from "@/data/types";
import { useLocateStandOut } from "@/hooks/useLocateStandOut";
import { byAvailability, byMinutes, INJURY_ROWS_SHOWN } from "@/lib/research/availability";
import { standOutTargets } from "@/lib/research/standOuts/targets";
import { formatWeighedMinutes } from "@/lib/research/studio/teamHealth";
import { InjuryRow } from "./InjuryRow";

/**
 * One team's injury report: who, the short reason, his averages, and whether he plays.
 * The three with the most minutes per game show; the rest fold under "Show more",
 * which opens on its own when a stand-out points at a folded player.
 */
export function InjuryReportCard({
  league,
  date,
  team,
  injuries,
  season,
  players,
  weighed,
  scale,
}: {
  league: string;
  date?: string;
  team: Team;
  injuries: readonly InjuryReportEntry[];
  /** The season on screen, so averages from last season say so. */
  season: number;
  players: readonly { id: string; name: string }[];
  /** Weighed minutes on this report. Null when there is nothing to weigh. */
  weighed: number | null;
  /** The larger of the two clubs. Null when neither club has a figure. */
  scale: number | null;
}) {
  const listed = useMemo(() => byMinutes(byAvailability(injuries)), [injuries]);
  const [open, setOpen] = useState(false);
  const listId = useId();
  const folded = listed.length - INJURY_ROWS_SHOWN;
  const shown = open ? listed : listed.slice(0, INJURY_ROWS_SHOWN);
  const revealFolded = useCallback(
    (targets: readonly string[], event: Event) => {
      if (open || !listed.slice(INJURY_ROWS_SHOWN).some((entry) => standOutTargets.injury(entry.id) === targets[0])) return;
      event.preventDefault();
      setOpen(true);
    },
    [open, listed],
  );
  useLocateStandOut(revealFolded);
  return (
    <div className="rounded-lg bg-card p-4">
      <div className="relative z-0 flex items-center gap-2.5">
        <TeamWash color={team.color} />
        <TeamLogo team={team} className="size-7!" />
        <div className="min-w-0 flex-1">
          <p className="wrap-break-word text-name font-semibold text-fg">
            <span data-fit="name">{team.nickname}</span>
          </p>
          <p className={listed.length === 0 ? "text-label text-fg-muted" : "text-label font-medium text-fg"}>{injuryCount(listed.length)}</p>
        </div>
        {weighed !== null ? (
          <p className="shrink-0 text-body font-semibold tabular-nums whitespace-nowrap">{formatWeighedMinutes(weighed)}</p>
        ) : null}
      </div>
      {scale !== null && scale > 0 ? (
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-fg/25" aria-hidden="true">
          {weighed !== null && weighed > 0 ? <div className="h-full rounded-full bg-fg" style={{ width: `${(weighed / scale) * 100}%` }} /> : null}
        </div>
      ) : null}
      {listed.length > 0 && weighed === null ? <p className="mt-1.5 text-label text-fg-muted">Minutes were not on this report.</p> : null}
      {listed.length === 0 ? null : (
        <ul id={listId} className="mt-3 space-y-2 max-sm:space-y-3">
          {shown.map((entry) => (
            <InjuryRow key={entry.id} league={league} date={date} entry={entry} season={season} players={players} />
          ))}
        </ul>
      )}
      {folded > 0 ? <ShowMoreButton open={open} folded={folded} controls={listId} onToggle={() => setOpen((value) => !value)} className="mt-2" /> : null}
    </div>
  );
}

/** How many players are on this team's injury report. */
function injuryCount(count: number): string {
  if (count === 0) return "No players injured";
  if (count === 1) return "1 player injured";
  return `${count} players injured`;
}
