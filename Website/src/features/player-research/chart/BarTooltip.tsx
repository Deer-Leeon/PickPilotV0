import type { CSSProperties } from "react";
import type { StatId } from "@/data/types";
import { formatShortDate } from "@/lib/format";
import { STAT_FAMILIES } from "@/lib/research/stats";
import type { ChartBar } from "@/lib/research/view";

export const barLabel = (bar: ChartBar, stat: StatId) => (stat === "DD" ? (bar.value === 1 ? "Yes" : "No") : String(bar.value));
export const venue = (isHome: boolean) => (isHome ? "vs" : "@");

/** The box score behind one bar, shown while it is hovered, focused or tapped. */
export function BarTooltip({ bar, stat, style }: { bar: ChartBar; stat: StatId; style: CSSProperties }) {
  const { game } = bar;
  return (
    <div
      role="status"
      style={style}
      className="pointer-events-none absolute -top-12 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-lg bg-active px-2.5 py-1.5 font-mono text-caption shadow-2xl sm:left-(--tip-left)"
    >
      <div className="font-bold text-fg">
        {formatShortDate(game.date)} {venue(game.isHome)} {game.opponentAbbr}: {barLabel(bar, stat)} {STAT_FAMILIES[stat].shortLabel}{" "}
        <span className={bar.hit ? "text-good-fg" : "text-bad-fg"}>({bar.hit ? "hit" : "miss"})</span>
      </div>
      <div className="mt-0.5 text-fg-soft">
        {game.min} MIN · {game.fgm}-{game.fga} FG · {game.fg3m}-{game.fg3a} 3PT · {game.ftm}-{game.fta} FT
      </div>
      <div className="text-fg-muted">
        Opp def #{game.oppRanks.dvp} · PnR def #{game.oppRanks.pnr} · {game.pf} PF
      </div>
    </div>
  );
}
