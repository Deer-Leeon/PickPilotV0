"use client";

import { formatWeekdayDate } from "@/lib/format";
import type { MockupInjuries } from "@/lib/research/studio/mockupInjuries";
import { seasonOfDate } from "@/lib/season";
import { InjuryReports } from "../../shared/injuries/InjuryReports";

/** Both clubs' saved injury reports, each player with his averages and how the club's leading scorer does without him. */
export function InjuriesMock({ row }: { row: MockupInjuries | undefined }) {
  if (!row?.away || !row.home || !row.gameDate) {
    return <p className="mt-5 text-body text-fg-muted">No saved game for this club.</p>;
  }
  if (!row.saved) {
    return <p className="mt-5 text-body text-fg-muted">No injury report was saved for this game.</p>;
  }
  return (
    <div className="mt-5">
      <InjuryReports
        league="nba"
        away={{ team: row.away.team, injuries: row.away.entries }}
        home={{ team: row.home.team, injuries: row.home.entries }}
        season={seasonOfDate(row.gameDate)}
        players={[]}
      />
      <p className="mt-4 text-caption text-fg-faint">
        {row.away.team.abbr} @ {row.home.team.abbr} · {formatWeekdayDate(row.gameDate)}
      </p>
    </div>
  );
}
