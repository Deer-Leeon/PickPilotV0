import { Term } from "@/components/ui/Term";
import { cn } from "@/lib/cn";
import { explain, type Definition } from "@/lib/glossary";
import type { StatId } from "@/data/types";
import type { PropLogBar, PropLogGame } from "@/lib/research/broadcast/propLog";
import { sliceAverage, summarizePropLog } from "@/lib/research/broadcast/propLog";
import { logTable, yesNoCount } from "@/lib/research/logColumns";
import { sideWord, type WordedLine } from "@/lib/research/propWording";
import { isYesNo, statValues } from "@/lib/research/stats";

const OLDER = { term: "24/25", definition: "Every game he played in 2024-25. Games he missed are not counted." };

/** This season's averages, each older season he played, and the games in the active window. */
export function PropLogSummary({
  log,
  prior,
  older = [],
  bars,
  stat,
  line,
  words,
}: {
  log: readonly PropLogGame[];
  /** 2025-26 games. The average is blank when he did not play. */
  prior: readonly PropLogGame[];
  /** 2024-25 games. The average is blank when he did not play. */
  older?: readonly PropLogGame[];
  bars: readonly PropLogBar[];
  stat: StatId;
  line: number;
  /** The posted prop, whose book and kind decide how each result reads. */
  words?: Pick<WordedLine, "book" | "milestone">;
}) {
  const summary = summarizePropLog(log, stat, line);
  const priorAvg = sliceAverage(statValues(prior, stat));
  const olderAvg = sliceAverage(statValues(older, stat));
  const table = logTable(stat);
  const yesNo = isYesNo(stat);
  // Six counts and a total need tighter cells on a phone.
  const wide = table.columns.length > 4;
  const cell = wide ? "px-1 @md:px-2" : "px-2";
  const edge = wide ? "px-1.5 @md:px-3" : "px-3";
  const windows = [
    { term: explain("SEASON"), label: "Season", games: log, count: null },
    ...(prior.length === 0 ? [] : [{ term: explain("PRIOR"), label: "25/26", games: prior, count: null }]),
    ...(older.length === 0 ? [] : [{ term: OLDER, label: "24/25", games: older, count: null }]),
    { term: explain("L10"), label: "L10", games: log, count: 10 },
    { term: explain("L5"), label: "L5", games: log, count: 5 },
  ];
  const games = new Map([...older, ...prior, ...log].map((game) => [game.id, game]));
  const rows = bars.flatMap((bar) => {
    const game = games.get(bar.id);
    return game ? [{ bar, game }] : [];
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-x-6 gap-y-2 rounded-lg bg-card px-3 py-2">
        <div className="min-w-0">
          <p className="text-caption text-fg-subtle">{yesNo ? "Hit" : "Average"}</p>
          <div className="mt-1 flex flex-wrap gap-x-6 gap-y-2">
            {yesNo ? (
              windows.map(({ term, label, games: from, count }) => (
                <div key={label}>
                  <p className="text-caption text-fg-muted">
                    <Term {...term}>{label}</Term>
                  </p>
                  <p className="mt-0.5 text-body tabular-nums text-fg">{yesNoCount(from, stat, count)}</p>
                </div>
              ))
            ) : (
              <>
                <AverageCell term={explain("SEASON")} label="Season" average={summary.seasonAvg} line={line} />
                {prior.length === 0 ? null : <AverageCell term={explain("PRIOR")} label="25/26" average={priorAvg} line={line} />}
                {older.length === 0 ? null : <AverageCell term={OLDER} label="24/25" average={olderAvg} line={line} />}
                <AverageCell term={explain("L10")} label="L10" average={summary.l10Avg} line={line} />
                <AverageCell term={explain("L5")} label="L5" average={summary.l5Avg} line={line} />
              </>
            )}
          </div>
        </div>
        {yesNo ? null : (
          <div className="self-end">
            <p className="text-caption text-fg-muted">Range</p>
            {summary.min !== null && summary.max !== null ? (
              <p className="mt-0.5 text-body tabular-nums text-fg">
                {trim(summary.min)}–{trim(summary.max)}
              </p>
            ) : null}
          </div>
        )}
      </div>
      <div className="rounded-lg bg-card px-2 py-2 text-label tabular-nums @3xl:max-h-80 @3xl:overflow-y-auto">
        <table className="w-full text-left">
          <thead className="text-caption text-fg-muted">
            <tr>
              <th className={cn(edge, "py-1.5 font-normal")}>Opp</th>
              {table.columns.map(({ key, label }) => (
                <th key={key} className={cn(cell, "py-1.5 font-normal")}>
                  {label}
                </th>
              ))}
              {table.total ? <th className={cn(cell, "py-1.5 font-normal")}>{table.total}</th> : null}
              <th className={cn(edge, "py-1.5 font-normal")} />
            </tr>
          </thead>
          <tbody>
            {rows.map(({ bar, game }) => (
              <tr key={bar.id} className="text-fg">
                <td className={cn(edge, "py-1 text-fg")}>{bar.matchup}</td>
                {table.columns.map(({ key }) => {
                  const value = game[key];
                  return (
                    <td key={key} className={cn(cell, "py-1")}>
                      {typeof value === "number" ? trim(value) : null}
                    </td>
                  );
                })}
                {table.total ? <td className={cn(cell, "py-1 text-fg")}>{trim(bar.total)}</td> : null}
                <td className={cn(edge, "py-1 text-right")}>
                  <span className={cn("text-caption", bar.hit ? "text-good-fg" : "text-bad-fg")}>{sideWord({ ...words, stat }, bar.hit ? "over" : "under")}</span>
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
