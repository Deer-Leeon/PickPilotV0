import { formatWeekdayDate } from "@/lib/format";
import type { MockupLastFive } from "@/lib/research/studio/mockupLastFive";
import { LastFiveLists } from "../../shared/LastFiveLists";

/** Both clubs' last five finished games before the matchup: opponent, result and score, and cover. */
export function LastFiveMock({ row }: { row: MockupLastFive | undefined }) {
  if (!row?.away || !row.home || !row.gameDate) {
    return <p className="mt-5 text-body text-fg-muted">No saved game for this club.</p>;
  }
  const matchup = `${row.away.team.abbr} @ ${row.home.team.abbr}`;
  return (
    <div className="mt-5">
      <LastFiveLists away={row.away} home={row.home} selected={row.side} />
      <p className="mt-4 text-caption text-fg-faint">
        {matchup} · {formatWeekdayDate(row.gameDate)}
      </p>
    </div>
  );
}
