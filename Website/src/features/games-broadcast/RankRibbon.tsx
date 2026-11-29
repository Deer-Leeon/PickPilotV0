import type { TeamWindowProfile } from "@/data/types";
import { cn } from "@/lib/cn";
import { formatOrdinal } from "@/lib/format";
import { teamRankRibbon } from "./teamRankRibbon";

interface RankRibbonProps {
  away: TeamWindowProfile;
  home: TeamWindowProfile;
}

/** Season radar ranks. Amber is the away advantage, emerald is the home advantage. */
export function RankRibbon({ away, home }: RankRibbonProps) {
  const cells = teamRankRibbon(away, home);

  return (
    <div className="rounded-xl border border-white/10 bg-[#11141B]/85 px-3 py-2">
      <div className="grid grid-cols-3 gap-x-2 gap-y-1.5 sm:grid-cols-6">
        {cells.map((cell) => (
          <div key={cell.id} className="text-center">
            <div className="font-mono text-[9px] uppercase tracking-[0.14em] text-warm-muted">{cell.label}</div>
            <div className="mt-0.5 font-mono text-[11px]">
              <span className={cn(Number.isFinite(cell.awayRank) && cell.advantage === "away" ? "font-semibold text-amber-300" : "text-warm-muted")}>
                {Number.isFinite(cell.awayRank) ? formatOrdinal(cell.awayRank) : "–"}
              </span>
              <span className="text-warm-muted/50"> vs </span>
              <span className={cn(Number.isFinite(cell.homeRank) && cell.advantage === "home" ? "font-semibold text-emerald-300" : "text-warm-muted")}>
                {Number.isFinite(cell.homeRank) ? formatOrdinal(cell.homeRank) : "–"}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
