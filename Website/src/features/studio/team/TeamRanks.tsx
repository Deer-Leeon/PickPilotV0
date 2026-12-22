"use client";

import { SegmentedControl } from "@/components/ui/SegmentedControl";
import type { StatWindow, TeamProfile, TeamStatKey } from "@/data/types";
import { formatAverage } from "@/lib/format";
import { sectionTitle } from "../shared/styles";

const WINDOWS: { value: StatWindow; label: string }[] = [
  { value: "l3", label: "L3" },
  { value: "l5", label: "L5" },
  { value: "season", label: "Season" },
];

const BARS: { label: string; key: TeamStatKey; percent: boolean }[] = [
  { label: "Points", key: "pts", percent: false },
  { label: "FG%", key: "fgPct", percent: true },
  { label: "3P%", key: "fg3Pct", percent: true },
  { label: "Rebounds", key: "reb", percent: false },
  { label: "Assists", key: "ast", percent: false },
  { label: "Turnovers", key: "tov", percent: false },
  { label: "Pace", key: "pace", percent: false },
];

/** This season's ranks for one club. Last season has none of these. */
export function TeamRanks({
  profile,
  ranks,
  teamCount,
  onRanks,
}: {
  profile: TeamProfile | null;
  ranks: StatWindow;
  teamCount: number;
  onRanks: (ranks: StatWindow) => void;
}) {
  const window = profile ? profile[ranks] : null;
  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className={sectionTitle}>Ranks</h2>
        <SegmentedControl label="Rank window" options={WINDOWS} value={ranks} onChange={onRanks} font="sans" />
      </div>
      {!profile ? (
        <p className="text-body text-fg-muted">No ranks for this season.</p>
      ) : !window ? (
        <p className="text-body text-fg-muted">Not enough games for {WINDOWS.find((entry) => entry.value === ranks)?.label} this season.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {BARS.map((bar) => {
            const cell = window.offense[bar.key];
            const width = teamCount <= 1 ? 100 : Math.max(8, ((teamCount - cell.rank) / (teamCount - 1)) * 100);
            return (
              <li key={bar.key} className="grid grid-cols-[7rem_minmax(0,1fr)_auto] items-center gap-3 text-body">
                <span className="text-fg-muted">{bar.label}</span>
                <span className="h-2 rounded-full bg-inset">
                  <span className="block h-full rounded-full bg-accent" style={{ width: `${width}%` }} />
                </span>
                <span className="whitespace-nowrap tabular-nums text-fg">
                  {bar.percent ? `${formatAverage(cell.value)}%` : formatAverage(cell.value)} <span className="text-fg-subtle">#{cell.rank}</span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
