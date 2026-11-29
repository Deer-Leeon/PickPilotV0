import { cn } from "@/lib/cn";
import type { StatId } from "@/data/types";
import type { PropLogBar, PropLogGame } from "./propLog";
import { summarizePropLog } from "./propLog";

/** Season averages and the games in the active window. */
export function PropLogSummary({
  log,
  bars,
  stat,
  line,
}: {
  log: readonly PropLogGame[];
  bars: readonly PropLogBar[];
  stat: StatId;
  line: number;
}) {
  const summary = summarizePropLog(log, stat, line);
  const games = new Map(log.map((game) => [game.id, game]));
  const rows = bars.flatMap((bar) => {
    const game = games.get(bar.id);
    return game ? [{ bar, game }] : [];
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 divide-x divide-white/[0.06] overflow-hidden rounded-lg border border-[#1F2633] bg-[#0E1117] sm:grid-cols-4">
        <AverageCell label="Season Avg" average={summary.seasonAvg} line={line} />
        <AverageCell label="L10 Avg" average={summary.l10Avg} line={line} />
        <AverageCell label="L5 Avg" average={summary.l5Avg} line={line} />
        <div className="px-3 py-2">
          <p className="font-mono text-[10px] tracking-[0.12em] text-warm-muted uppercase">Range</p>
          {summary.min !== null && summary.max !== null ? (
            <p className="mt-0.5 font-mono text-sm tabular-nums text-white">
              {trim(summary.min)}–{trim(summary.max)}
            </p>
          ) : null}
        </div>
      </div>
      <div className="max-h-[140px] overflow-y-auto rounded-lg border border-[#1F2633] bg-[#0E1117] text-xs font-mono tabular-nums">
        <table className="w-full text-left">
          <thead className="text-[10px] tracking-[0.12em] text-warm-muted uppercase">
            <tr>
              <th className="px-3 py-1.5 font-normal">Opp</th>
              <th className="px-2 py-1.5 font-normal">Pts</th>
              <th className="px-2 py-1.5 font-normal">Reb</th>
              <th className="px-2 py-1.5 font-normal">Ast</th>
              <th className="px-2 py-1.5 font-normal">3pm</th>
              <th className="px-2 py-1.5 font-normal">Total</th>
              <th className="px-3 py-1.5 font-normal" />
            </tr>
          </thead>
          <tbody>
            {rows.map(({ bar, game }) => (
              <tr key={bar.id} className="text-warm">
                <td className="px-3 py-1 text-white">{bar.matchup}</td>
                <td className="px-2 py-1">{trim(game.pts)}</td>
                <td className="px-2 py-1">{trim(game.reb)}</td>
                <td className="px-2 py-1">{trim(game.ast)}</td>
                <td className="px-2 py-1">{trim(game.threes)}</td>
                <td className="px-2 py-1 text-white">{trim(bar.total)}</td>
                <td className="px-3 py-1 text-right">
                  <span className={cn("text-[10px]", bar.hit ? "text-emerald-300" : "text-red-300/80")}>{bar.hit ? "OVER" : "UNDER"}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AverageCell({ label, average, line }: { label: string; average: number | null; line: number }) {
  const gap = average === null ? null : average - line;
  return (
    <div className="px-3 py-2">
      <p className="font-mono text-[10px] tracking-[0.12em] text-warm-muted uppercase">{label}</p>
      {average !== null && gap !== null ? (
        <p className="mt-0.5 font-mono text-sm tabular-nums text-white">
          {average.toFixed(1)}
          <span className={cn("ml-1.5 text-[11px]", gap > 0 ? "text-emerald-300" : gap < 0 ? "text-red-300/80" : "text-warm-muted")}>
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
