import { formatWeekdayDate } from "@/lib/format";
import type { MockupTop25 } from "@/lib/research/studio/mockupTop25";
import { Top25Club } from "../../shared/Top25Club";

/** Both clubs' record against AP Top 25 opponents, with the rank that week. */
export function Top25Mock({ row, matchup = false }: { row: MockupTop25 | undefined; matchup?: boolean }) {
  if (!row?.away || !row.home || !row.gameDate) {
    return <p className={`${matchup ? "" : "mt-5 "}text-body text-fg-muted`}>No saved game for this club.</p>;
  }
  return (
    <div className={matchup ? undefined : "mt-5"}>
      <div className="grid gap-4 @3xl:grid-cols-2">
        <Top25Club club={row.away} selected={row.side === "away"} />
        <Top25Club club={row.home} selected={row.side === "home"} />
      </div>
      {matchup ? null : (
        <p className="mt-4 text-caption text-fg-faint">
          {row.away.team.abbr} @ {row.home.team.abbr} · {formatWeekdayDate(row.gameDate)}
        </p>
      )}
    </div>
  );
}
