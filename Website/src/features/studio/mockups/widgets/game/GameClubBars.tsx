import { cn } from "@/lib/cn";
import type { LiveTeamTotals, MockupLiveGame } from "@/lib/research/studio/mockupLive";
import { TEAM_STATS_SHOWN, teamStatRows, type TeamStatRow } from "@/lib/research/studio/teamStatRows";
import { fieldLabel } from "../../../shared/styles";

const FIGURE = "min-w-14 rounded-md px-2 py-0.5 text-body tabular-nums text-fg";
const LEADER = "bg-saved font-semibold text-saved-fg";

/** Both clubs' team stats from the plays, as of the playhead: two columns, the leader filled, the rows after six folded. */
export function GameClubBars({ game, away, home }: { game: MockupLiveGame; away: LiveTeamTotals; home: LiveTeamTotals }) {
  const rows = teamStatRows(away, home);
  return (
    <div className="group/stats">
      <p className={fieldLabel}>Team stats</p>
      <div className="mt-2 grid grid-cols-[1fr_auto_1fr] items-center gap-y-1">
        <p className="px-2 text-caption font-semibold text-fg">{game.away.abbr}</p>
        <span />
        <p className="px-2 text-right text-caption font-semibold text-fg">{game.home.abbr}</p>
        {rows.slice(0, TEAM_STATS_SHOWN).map((row) => (
          <StatRow key={row.label} row={row} />
        ))}
      </div>
      <div className="hidden grid-cols-[1fr_auto_1fr] items-center gap-y-1 group-has-[[data-stats-fold]:checked]/stats:grid">
        {rows.slice(TEAM_STATS_SHOWN).map((row) => (
          <StatRow key={row.label} row={row} />
        ))}
      </div>
      <label className="tap-target relative mt-2 inline-flex cursor-pointer rounded-md px-1 text-label font-medium text-fg-muted select-none hover:text-fg">
        <input type="checkbox" data-stats-fold="" className="absolute inset-0 cursor-pointer appearance-none rounded-md" />
        <span className="pointer-events-none group-has-[[data-stats-fold]:checked]/stats:hidden">Show all</span>
        <span className="pointer-events-none hidden group-has-[[data-stats-fold]:checked]/stats:inline">Show fewer</span>
      </label>
    </div>
  );
}

function StatRow({ row }: { row: TeamStatRow }) {
  return (
    <>
      <p className={cn(FIGURE, "justify-self-start", row.leader === "away" && LEADER)}>{row.away}</p>
      <p className="px-3 text-center text-caption font-medium text-fg-muted">{row.label}</p>
      <p className={cn(FIGURE, "justify-self-end text-right", row.leader === "home" && LEADER)}>{row.home}</p>
    </>
  );
}
