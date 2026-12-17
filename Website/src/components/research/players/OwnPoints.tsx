"use client";

import { TeamLogo } from "@/components/media/TeamLogo";
import { ownPointsReading, type OwnPointsGame } from "@/lib/research/similar";
import { pointsNight, PointsResultList } from "./PointsResultList";

/** His latest games against tonight's points line, beside the similar-players list. */
export function OwnPoints({ games, line, name }: { games: readonly OwnPointsGame[]; line: number; name: string }) {
  const reading = ownPointsReading(games, line, name);
  if (!reading) return null;
  return (
    <PointsResultList
      label="His points"
      sentence={
        <>
          <span className="text-fg">{reading.name}</span> is <span className="tabular-nums text-fg">{reading.hits}</span> of{" "}
          <span className="tabular-nums text-fg">{reading.total}</span> on points.
        </>
      }
      rows={reading.rows.map((row) => ({
        key: `${row.opponent}-${row.date}`,
        mark: <TeamLogo team={{ abbr: row.opponent, logoKey: row.logoKey }} />,
        title: `${row.isHome ? "vs" : "@"} ${row.opponent}`,
        caption: pointsNight(row.date),
        line: row.line,
        result: row.result,
      }))}
    />
  );
}
