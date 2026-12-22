import { TeamLogo } from "@/components/media/TeamLogo";
import { cn } from "@/lib/cn";
import type { LiveScoringSummary } from "@/lib/research/studio/liveSummary";
import type { MockupLiveGame } from "@/lib/research/studio/mockupLive";
import { fieldLabel } from "../../../shared/styles";

function shown(value: number | null): string {
  return value === null ? "—" : String(value);
}

/**
 * Points in each period as of the playhead, then the Total row. A period not
 * reached yet stays a dash. Choosing a period moves the playhead to its last play.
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
  onPick: (order: number) => void;
}) {
  return (
    <div>
      <p className={fieldLabel}>Scoring summary</p>
      <table className="mt-2 w-full border-separate border-spacing-y-1 text-label tabular-nums">
        <thead>
          <tr className={fieldLabel}>
            <th scope="col" className="w-20 px-2 text-left font-medium">
              <span className="sr-only">Period</span>
            </th>
            {[game.away, game.home].map((team) => (
              <th key={team.id} scope="col" className="px-2 text-right font-medium">
                <span className="inline-flex items-center gap-1.5">
                  <TeamLogo team={team} className="size-5!" />
                  {team.abbr}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {summary.rows.map((row) => {
            const end = ends[row.period] ?? null;
            const reached = row.away !== null || row.home !== null;
            const selected = period === row.period;
            return (
              <tr key={row.period} className={selected ? "bg-selected text-selected-fg" : reached ? "bg-raised text-fg" : "bg-raised text-fg-faint"}>
                <th scope="row" className="rounded-l-lg p-0 text-left font-medium">
                  <button
                    type="button"
                    disabled={!reached || end === null}
                    onClick={() => {
                      if (end !== null) onPick(end);
                    }}
                    className="tap-target w-full rounded-l-lg px-2 py-1.5 text-left max-sm:min-h-11 enabled:hover:bg-tint"
                  >
                    {row.label}
                  </button>
                </th>
                <td className="px-2 py-1.5 text-right">{shown(row.away)}</td>
                <td className="rounded-r-lg px-2 py-1.5 text-right">{shown(row.home)}</td>
              </tr>
            );
          })}
          <tr className="font-semibold text-fg">
            <th scope="row" className="px-2 py-1.5 text-left">
              Total
            </th>
            {(["away", "home"] as const).map((side) => (
              <td
                key={side}
                className={cn("rounded-lg px-2 py-1.5 text-right", summary.leader === side && "bg-selected text-selected-fg")}
              >
                {shown(summary.total[side])}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
