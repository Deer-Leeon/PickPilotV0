import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/cn";
import { lineupLabel, type LineupStanding } from "@/lib/research/expectedLineup";

/** "Confirmed starters" or "Expected starters" as a badge, with "Not locked in" beside an expected one. */
export function LineupStatus({ status, className }: { status: LineupStanding; className?: string }) {
  const label = lineupLabel(status);
  return (
    <span className={cn("inline-flex flex-wrap items-center gap-x-2 gap-y-1", className)}>
      <Badge tone={label.tone}>{label.label}</Badge>
      {label.note ? <span className="text-caption text-fg-muted">{label.note}</span> : null}
    </span>
  );
}
