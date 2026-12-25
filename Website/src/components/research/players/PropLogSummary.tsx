import { Term } from "@/components/ui/Term";
import { cn } from "@/lib/cn";
import { explain, type Definition } from "@/lib/glossary";
import type { StatId } from "@/data/types";
import type { PropLogBar, PropLogGame } from "@/lib/research/broadcast/propLog";
import { sliceAverage, summarizePropLog } from "@/lib/research/broadcast/propLog";
import { getStatValue } from "@/lib/research/stats";

/** This season's averages, last season's average, and the games in the active window. */
export function PropLogSummary({
  log,
  prior,
  bars,
  stat,
  line,
}: {
  log: readonly PropLogGame[];
  /** 2025-26 games. The average is blank when he did not play. */
  prior: readonly PropLogGame[];
  bars: readonly PropLogBar[];
  stat: StatId;
  line: number;
}) {
  const summary = summarizePropLog(log, stat, line);
  const priorAvg = sliceAverage(prior.map((game) => getStatValue(game, stat)));
  const games = new Map([...log, ...prior].map((game) => [game.id, game]));
  const rows = bars.flatMap((bar) => {
    const game = games.get(bar.id);
    return game ? [{ bar, game }] : [];
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-x-6 gap-y-2 rounded-lg bg-card px-3 py-2">
        <div className="min-w-0">
          <p className="text-caption text-fg-subtle">Average</p>
          <div className="mt-1 flex flex-wrap gap-x-6 gap-y-2">
            <AverageCell term={explain("SEASON")} label="Season" average={summary.seasonAvg} line={line} />
            {prior.length === 0 ? null : <AverageCell term={explain("PRIOR")} label="2025" average={priorAvg} line={line} />}
            <AverageCell term={explain("L10")} label="L10" average={summary.l10Avg} line={line} />
            <AverageCell term={explain("L5")} label="L5" average={summary.l5Avg} line={line} />
          </div>
        </div>
        <div className="self-end">
          <p className="text-caption text-fg-muted">Range</p>
          {summary.min !== null && summary.max !== null ? (
            <p className="mt-0.5 text-body tabular-nums text-fg">
              {trim(summary.min)}–{trim(summary.max)}
            </p>
          ) : null}
        </div>
      </div>
      <div className="rounded-lg bg-card px-2 py-2 text-label tabular-nums @3xl:max-h-80 @3xl:overflow-y-auto">
        <table className="w-full text-left">
          <thead className="text-caption text-fg-muted">
            <tr>
              <th className="px-3 py-1.5 font-normal">Opp</th>
              <th className="px-2 py-1.5 font-normal">PTS</th>
              <th className="px-2 py-1.5 font-normal">REB</th>
              <th className="px-2 py-1.5 font-normal">AST</th>
              <th className="px-2 py-1.5 font-normal">3PM</th>
              <th className="px-2 py-1.5 font-normal">Total</th>
              <th className="px-3 py-1.5 font-normal" />
            </tr>
          </thead>
          <tbody>
            {rows.map(({ bar, game }) => (
              <tr key={bar.id} className="text-fg">
                <td className="px-3 py-1 text-fg">{bar.matchup}</td>
                <td className="px-2 py-1">{trim(game.pts)}</td>
                <td className="px-2 py-1">{trim(game.reb)}</td>
                <td className="px-2 py-1">{trim(game.ast)}</td>
                <td className="px-2 py-1">{trim(game.threes)}</td>
                <td className="px-2 py-1 text-fg">{trim(bar.total)}</td>
                <td className="px-3 py-1 text-right">
                  <span className={cn("text-caption", bar.hit ? "text-good-fg" : "text-bad-fg")}>{bar.hit ? "Over" : "Under"}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AverageCell({ term, label, average, line }: { term: Definition; label: string; average: number | null; line: number }) {
  const gap = average === null ? null : average - line;
  return (
    <div>
      <p className="text-caption text-fg-muted">
        <Term {...term}>{label}</Term>
      </p>
      {average !== null && gap !== null ? (
        <p className="mt-0.5 text-body tabular-nums text-fg">
          {average.toFixed(1)}
          <span className={cn("ml-1.5 text-label", gap > 0 ? "text-good-fg" : gap < 0 ? "text-bad-fg" : "text-fg-muted")}>
            {gap > 0 ? `+${gap.toFixed(1)}` : gap.toFixed(1)}
          </span>
        </p>
      ) : null}
    </div>
  );
}

function trim(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}
