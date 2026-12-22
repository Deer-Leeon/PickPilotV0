import type { BenchDepth, Team } from "@/data/types";
import { formatPercent } from "@/lib/format";
import { LineupTeamMark } from "../lineups/LineupTeamMark";
import { SplitRing } from "../ring/SplitRing";
import { nested } from "../styles";
import { BENCH_OPACITY, BenchBars } from "./BenchBars";

/**
 * One club's starters against its bench: a ring for the starters' share of
 * minutes, bench points per game, and the two split bars. No games in the
 * sample says so, never a zero line.
 */
export function BenchClub({ team, depth, color, sampleLabel }: { team: Team; depth: BenchDepth | null; color: string; sampleLabel: string }) {
  if (!depth) {
    return <p className={`${nested} p-5 text-body text-fg-muted`}>{team.abbr} has no games in this sample.</p>;
  }
  const share = formatPercent(depth.starterMinShare);
  return (
    <section data-bench-club={team.abbr} className={`${nested} @container min-w-0 p-5`}>
      <LineupTeamMark team={team} />
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-4">
        <SplitRing
          parts={[
            { id: "starters", share: depth.starterMinShare, color },
            { id: "bench", share: 1 - depth.starterMinShare, color, opacity: BENCH_OPACITY },
          ]}
          figure={share}
          caption="Starters' min"
          label={`${team.abbr} starters play ${share} of the minutes`}
        />
        <div className="min-w-0">
          <p data-bench-points="" className="text-headline font-bold tabular-nums text-fg">
            {depth.bench.pts.toFixed(1)}
          </p>
          <p className="text-label text-fg-muted">Bench points per game</p>
        </div>
      </div>
      <BenchBars depth={depth} color={color} />
      <p className="mt-4 text-caption text-fg-subtle">
        {sampleLabel} · {depth.games === 1 ? "1 game" : `${depth.games} games`}
      </p>
    </section>
  );
}