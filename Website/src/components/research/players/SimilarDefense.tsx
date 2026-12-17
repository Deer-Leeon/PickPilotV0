"use client";

import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import type { SimilarPlayerComp } from "@/data/types";
import { defenseReading } from "@/lib/research/similar";
import { routes } from "@/lib/routes";
import { pointsNight, PointsResultList } from "./PointsResultList";

/** "forwards" as the first word of the sentence. */
function lead(group: string): string {
  return group ? group.charAt(0).toUpperCase() + group.slice(1) : group;
}

/** How tonight's defense has treated players at his position, on their points lines. A row opens that player's page. */
export function SimilarDefense({
  league,
  comps,
  group,
  opponent,
  onOpen,
}: {
  league: string;
  comps: readonly SimilarPlayerComp[];
  group: string;
  opponent: string;
  onOpen: (playerId: string, date: string) => void;
}) {
  const reading = defenseReading(comps, group, opponent);
  if (!reading) return null;
  return (
    <PointsResultList
      label="Similar players on points"
      sentence={
        <>
          <span className="text-fg">{lead(reading.group)}</span> are <span className="tabular-nums text-fg">{reading.hits}</span> of{" "}
          <span className="tabular-nums text-fg">{reading.total}</span> against <span className="text-fg">{reading.opponent}</span> on points.
        </>
      }
      rows={reading.rows.map((row) => ({
        key: `${row.name}-${row.date}`,
        mark: <PlayerAvatar name={row.name} headshotKey={row.headshotKey} />,
        title: row.name,
        caption: `${row.team} · ${pointsNight(row.date)}`,
        line: row.line,
        result: row.result,
        href: routes.studioPlayers(league, row.playerId, row.date),
        onOpen: () => onOpen(row.playerId, row.date),
      }))}
    />
  );
}
