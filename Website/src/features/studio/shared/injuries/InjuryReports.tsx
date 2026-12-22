"use client";

import type { InjuryReportEntry, Team } from "@/data/types";
import { weighedMinutes } from "@/lib/research/studio/teamHealth";
import { InjuryReportCard } from "./InjuryReportCard";

interface ReportSide {
  team: Team;
  injuries: readonly InjuryReportEntry[];
}

/** Both clubs' reports side by side from a 36rem container, their weighed minutes on one scale. */
export function InjuryReports({
  league,
  date,
  away,
  home,
  season,
  players,
}: {
  league: string;
  date?: string;
  away: ReportSide;
  home: ReportSide;
  season: number;
  /** The game's rotation, so a sourced note can link the teammate it names. */
  players: readonly { id: string; name: string }[];
}) {
  const awayMinutes = weighedMinutes(away.injuries);
  const homeMinutes = weighedMinutes(home.injuries);
  const scale = awayMinutes === null && homeMinutes === null ? null : Math.max(awayMinutes ?? 0, homeMinutes ?? 0);
  return (
    <div className="grid grid-cols-1 gap-4 @xl:grid-cols-2">
      {[
        { side: away, weighed: awayMinutes },
        { side: home, weighed: homeMinutes },
      ].map(({ side, weighed }) => (
        <InjuryReportCard
          key={side.team.id}
          league={league}
          date={date}
          team={side.team}
          injuries={side.injuries}
          season={season}
          players={players}
          weighed={weighed}
          scale={scale}
        />
      ))}
    </div>
  );
}
