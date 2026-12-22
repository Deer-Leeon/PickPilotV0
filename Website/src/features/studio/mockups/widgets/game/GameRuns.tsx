import { cn } from "@/lib/cn";
import type { LiveRun, PeriodKind } from "@/lib/research/studio/mockupLive";
import { periodLabel } from "@/lib/research/studio/mockupLive";
import { fieldLabel } from "../../../shared/styles";

/** Unanswered runs of 8 or more. Choosing one moves the playhead to the last play of that run. */
export function GameRuns({
  runs,
  playhead,
  kind = "quarters",
  onPick,
}: {
  runs: readonly LiveRun[];
  playhead: number | null;
  kind?: PeriodKind;
  onPick: (order: number) => void;
}) {
  return (
    <div>
      <p className={fieldLabel}>Runs</p>
      {runs.length === 0 ? (
        <p className="mt-2 text-body text-fg-muted">No unanswered run of 8 yet.</p>
      ) : (
        <div className="mt-2 flex flex-wrap gap-2">
          {runs.map((run) => {
            const selected = playhead !== null && playhead >= run.startOrder && playhead <= run.endOrder;
            return (
              <button
                key={`${run.team}-${run.startOrder}`}
                type="button"
                onClick={() => onPick(run.endOrder)}
                className={cn(
                  "tap-target max-sm:min-h-11 rounded-full px-3 text-label font-medium",
                  selected ? "bg-selected text-selected-fg" : "bg-raised text-fg-muted hover:text-fg active:bg-tint",
                )}
              >
                <span data-fit>
                  {run.team} {run.label} · {periodLabel(run.period, kind)}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
