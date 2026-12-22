import { cn } from "@/lib/cn";
import type { LivePlay } from "@/lib/research/studio/mockupLive";

/** The plays in the log, newest first. The current play is filled. */
export function GameTape({
  plays,
  playhead,
  onPick,
}: {
  plays: readonly LivePlay[];
  playhead: number | null;
  onPick: (order: number) => void;
}) {
  const rows = [...plays].reverse();
  if (rows.length === 0) {
    return <p className="px-4 py-3 text-body text-fg-muted">No plays on this tape.</p>;
  }
  return (
    <ol className="flex w-full min-w-0 flex-col gap-1 px-4 py-3">
      {rows.map((play) => {
        const selected = play.order === playhead;
        return (
          <li key={play.order} className="min-w-0">
            <button
              type="button"
              onClick={() => onPick(play.order)}
              className={cn(
                "tap-target flex w-full max-sm:min-h-11 items-start gap-2 rounded-lg px-2 py-1.5 text-left",
                selected ? "bg-selected text-selected-fg" : "bg-raised text-fg hover:bg-tint active:bg-tint",
              )}
            >
              <span data-fit className="w-12 shrink-0 text-caption tabular-nums text-fg-muted">
                {play.clock ?? "—"}
              </span>
              <span data-fit className="w-10 shrink-0 text-caption font-medium">
                {play.team ?? "—"}
              </span>
              <span className="min-w-0 flex-1 wrap-break-word text-body">{play.text}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
