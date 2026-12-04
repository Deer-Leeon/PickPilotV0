import { Card } from "@/components/ui/Card";
import type { Team, TeamWindowProfile } from "@/data/types";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { RadarChart } from "./RadarChart";

interface ComparisonRadarCardProps {
  away: Team;
  home: Team;
  awayProfile: TeamWindowProfile;
  homeProfile: TeamWindowProfile;
}

/** Both teams' league ranks on one radar. The card is a size container, so the legend notes show by its width. */
export function ComparisonRadarCard({ away, home, awayProfile, homeProfile }: ComparisonRadarCardProps) {
  return (
    <Card className="@container flex min-h-0 flex-col px-4 py-4 shadow-lg sm:px-5" {...flashKey(standOutTargets.comparison)}>
      <h2 className="mb-4 text-name font-bold tracking-tight text-fg">Team ranks</h2>
      <div className="flex min-h-80 flex-1 flex-col items-center justify-between">
        <div className="flex w-full shrink-0 items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-label">
            <span className="size-2.5 rounded-full bg-away" />
            <span className="font-semibold text-fg">{away.abbr}</span>
            <span className="hidden text-caption text-fg-muted @sm:inline">(left rank)</span>
          </div>
          <span className="hidden font-mono text-caption text-fg-subtle @sm:inline">Outer ring = #1 NBA</span>
          <div className="flex items-center gap-2 text-label">
            <span className="size-2.5 rounded-full bg-good-fg" />
            <span className="font-semibold text-good-fg">{home.abbr}</span>
            <span className="hidden text-caption text-good-fg/70 @sm:inline">(right rank)</span>
          </div>
        </div>
        <div className="flex min-h-0 w-full flex-1 items-center justify-center py-2">
          <RadarChart awayAbbr={away.abbr} homeAbbr={home.abbr} away={awayProfile.radar} home={homeProfile.radar} />
        </div>
      </div>
    </Card>
  );
}
