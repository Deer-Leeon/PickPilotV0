import { formatWeekdayDate } from "@/lib/format";
import type { MockupSplits } from "@/lib/research/studio/mockupSplits";
import { SplitsClub } from "../../shared/SplitsClub";

/** Home, road, and neutral records and points per game for both clubs, and whether this game is at a neutral site. */
export function SplitsMock({ row, matchup = false }: { row: MockupSplits | undefined; matchup?: boolean }) {
  if (!row?.away || !row.home || !row.gameDate) {
    return <p className={`${matchup ? "" : "mt-5 "}text-body text-fg-muted`}>No saved game for this club.</p>;
  }
  return (
    <div className={matchup ? undefined : "mt-5"}>
      <div className="grid gap-4 @3xl:grid-cols-2">
        <SplitsClub club={row.away} selected={row.side === "away"} />
        <SplitsClub club={row.home} selected={row.side === "home"} />
      </div>
      {matchup ? null : (
        <p className="mt-4 text-caption text-fg-faint">
          {row.away.team.abbr} @ {row.home.team.abbr} · {formatWeekdayDate(row.gameDate)}
          {row.neutral === true ? " · Neutral site" : null}
        </p>
      )}
    </div>
  );
}
