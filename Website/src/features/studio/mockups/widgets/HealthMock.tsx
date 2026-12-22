import { formatWeekdayDate } from "@/lib/format";
import type { MockupRest } from "@/lib/research/studio/teamRest";
import { RestPair } from "../../shared/health/RestPair";

/** Both clubs' rest before the game: a battery, a sentence, and the last eight days. */
export function HealthMock({ rest }: { rest: MockupRest | undefined }) {
  if (!rest) return <p className="mt-5 text-body text-fg-muted">No schedule was saved for this club.</p>;
  if (!rest.gameDate || !rest.opponent) {
    return <p className="mt-5 text-body text-fg-muted">{rest.club.team.fullName} has no saved game.</p>;
  }
  return (
    <div className="mt-5">
      <RestPair clubs={[rest.club, rest.opponent]} selectedId={rest.club.team.id} />
      <p className="mt-4 text-caption text-fg-subtle">Days off before the game, from the saved schedule</p>
      <p className="text-caption text-fg-faint">{formatWeekdayDate(rest.gameDate)}</p>
    </div>
  );
}
