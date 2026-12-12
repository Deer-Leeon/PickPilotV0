import { expectedLineup, type LineupStanding } from "@/lib/research/expectedLineup";

/** The two lines on a lineup that is still expected. A confirmed lineup draws nothing. */
export function ExpectedLineupCaption({ status }: { status: LineupStanding }) {
  const words = expectedLineup(status);
  if (!words) return null;
  return (
    <div className="mb-3">
      <p className="text-label font-medium text-fg">{words.starters}</p>
      <p className="text-caption text-fg-muted">{words.note}</p>
    </div>
  );
}
