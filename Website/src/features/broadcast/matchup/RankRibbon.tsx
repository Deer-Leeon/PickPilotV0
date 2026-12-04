import type { TeamWindowProfile } from "@/data/types";
import { cn } from "@/lib/cn";
import { formatOrdinal } from "@/lib/format";
import { teamRankRibbon } from "@/lib/research/broadcast/teamRankRibbon";

interface RankRibbonProps {
  away: TeamWindowProfile;
  home: TeamWindowProfile;
}

/** Season radar ranks. Amber is the away advantage, emerald is the home advantage. */
export function RankRibbon({ away, home }: RankRibbonProps) {
  const cells = teamRankRibbon(away, home);

  return (
    <div className="rounded-xl bg-panel/85 px-3 py-2">
      <div className="grid grid-cols-3 gap-x-2 gap-y-1.5 sm:grid-cols-6">
        {cells.map((cell) => (
          <div key={cell.id} className="text-center">
            <div className="text-caption text-fg-muted">{cell.label}</div>
            <div className="mt-0.5 font-mono text-label">
              <span className={cn(Number.isFinite(cell.awayRank) && cell.advantage === "away" ? "font-semibold text-away" : "text-fg-muted")}>
                {Number.isFinite(cell.awayRank) ? formatOrdinal(cell.awayRank) : "–"}
              </span>
              <span className="text-fg-faint"> vs </span>
              <span className={cn(Number.isFinite(cell.homeRank) && cell.advantage === "home" ? "font-semibold text-good-fg" : "text-fg-muted")}>
                {Number.isFinite(cell.homeRank) ? formatOrdinal(cell.homeRank) : "–"}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
