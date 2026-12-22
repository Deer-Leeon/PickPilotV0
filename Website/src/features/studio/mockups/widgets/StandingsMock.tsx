import { formatWeekdayDate } from "@/lib/format";
import type { MockupStandings } from "@/lib/research/studio/mockupStandings";
import { ConferenceTables } from "../../shared/ConferenceTables";
import { StandingsLists } from "../../shared/StandingsLists";

/** Both clubs' conference rank, record, home, and road, then each club's whole conference. His club is marked. */
export function StandingsMock({ row }: { row: MockupStandings | undefined }) {
  if (!row?.away || !row.home || !row.gameDate) {
    return <p className="mt-5 text-body text-fg-muted">No saved game for this club.</p>;
  }
  const matchup = `${row.away.team.abbr} @ ${row.home.team.abbr}`;
  const selectedAbbr = row.side === "away" ? row.away.team.abbr : row.side === "home" ? row.home.team.abbr : null;
  return (
    <div className="mt-5">
      <StandingsLists away={row.away} home={row.home} selected={row.side} />
      {row.tables.length > 0 ? (
        <div className="mt-5">
          <ConferenceTables tables={row.tables} selectedAbbr={selectedAbbr} />
        </div>
      ) : null}
      <p className="mt-4 text-caption text-fg-faint">
        {row.tables.length > 0 ? "Standings before " : null}
        {matchup} · {formatWeekdayDate(row.gameDate)}
      </p>
    </div>
  );
}
