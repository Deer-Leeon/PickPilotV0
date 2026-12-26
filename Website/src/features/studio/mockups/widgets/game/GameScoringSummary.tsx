import { TeamLogo } from "@/components/media/TeamLogo";
import { cn } from "@/lib/cn";
import type { LiveScoringSummary } from "@/lib/research/studio/liveSummary";
import type { MockupLiveGame } from "@/lib/research/studio/mockupLive";
import { fieldLabel } from "../../../shared/styles";

function shown(value: number | null): string {
  return value === null ? "—" : String(value);
}

/**
 * A linescore: each club is a row, each period a column, then the total.
 * A period not reached yet stays a dash. Choosing a period highlights
 * its last play, or on a final moves the playhead there.
 */
export function GameScoringSummary({
  game,
  summary,
  period,
  ends,
  onPick,
}: {
  game: MockupLiveGame;
  summary: LiveScoringSummary;
  /** The period the playhead is in. */
  period: number | null;
  ends: Readonly<Record<number, number | null>>;
  onPick?: (order: number) => void;
}) {
  const clubs = [
    { side: "away" as const, team: game.away },
    { side: "home" as const, team: game.home },
  ];
  return (
    <div>
      <p className={fieldLabel}>Scoring summary</p>
      <table className="mt-2 w-full border-separate border-spacing-1 text-label tabular-nums">
        <thead>
          <tr className={fieldLabel}>
            <th scope="col" className="px-2 text-left font-medium">
              <span className="sr-only">Club</span>
            </th>
            {summary.rows.map((row) => {
              const end = ends[row.period] ?? null;
              const reached = row.away !== null || row.home !== null;
              const selected = period === row.period;
              return (
                <th key={row.period} scope="col" className={cn("rounded-lg p-0 text-center font-medium", selected && "bg-selected text-selected-fg")}>
                  {onPick ? (
                    <button
                      type="button"
                      disabled={!reached || end === null}
                      onClick={() => {
                        if (end !== null) onPick(end);
                      }}
                      className="tap-target w-full rounded-lg px-1.5 py-1.5 text-center max-sm:min-h-11 max-sm:min-w-11 enabled:hover:bg-tint"
                    >
                      {row.label}
                    </button>
                  ) : (
                    <span className="block px-1.5 py-1.5">{row.label}</span>
                  )}
                </th>
              );
            })}
            <th scope="col" className="px-1.5 py-1.5 text-center font-medium">
              T
            </th>
          </tr>
        </thead>
        <tbody>
          {clubs.map(({ side, team }) => (
            <tr key={team.id} className="text-fg">
              <th scope="row" className="rounded-lg bg-raised px-2 py-1.5 text-left font-medium">
                <span className="inline-flex items-center gap-1.5">
                  <TeamLogo team={team} className="size-5!" />
                  {team.abbr}
                </span>
              </th>
              {summary.rows.map((row) => {
                const selected = period === row.period;
                const reached = row.away !== null || row.home !== null;
                return (
                  <td
                    key={row.period}
                    className={cn(
                      "rounded-lg px-1.5 py-1.5 text-center",
                      selected ? "bg-selected font-semibold text-selected-fg" : reached ? "bg-raised" : "bg-raised text-fg-faint",
                    )}
                  >
                    {shown(row[side])}
                  </td>
                );
              })}
              <td className={cn("rounded-lg px-1.5 py-1.5 text-center font-semibold", summary.leader === side ? "bg-selected text-selected-fg" : "bg-raised")}>
                {shown(summary.total[side])}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
