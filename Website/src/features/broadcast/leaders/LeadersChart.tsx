"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { EmptyState } from "@/components/ui/EmptyState";
import type { BroadcastPropGame } from "@/lib/research/broadcast/broadcastProps";
import { edgeRows, type PropCategory } from "@/lib/research/broadcast/propQueue";
import { routes } from "@/lib/routes";
import { useBroadcastPalette, withBroadcastPalette } from "../shell/broadcastPalette";
import { EdgeRadarFilters } from "./EdgeRadarFilters";
import { EdgeRadarView } from "./EdgeRadarView";

/** Leaders' Chart view: every featured prop on the slate, hit rate against the line, with its own stat and grade filters. */
export function LeadersChart({
  league,
  games,
  gameId,
  date,
}: {
  league: string;
  /** The slate's props with each player's log. */
  games: readonly BroadcastPropGame[];
  /** The context bar's game, or null for the whole slate. */
  gameId: string | null;
  /** Left out for today. */
  date?: string;
}) {
  const router = useRouter();
  const { palette } = useBroadcastPalette();
  const [category, setCategory] = useState<PropCategory>("ALL");
  const [gradeTopOnly, setGradeTopOnly] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const rows = edgeRows(games, gameId ?? "all", category, gradeTopOnly);

  return (
    <div className="flex flex-col gap-3 @3xl:min-h-0 @3xl:flex-1">
      <EdgeRadarFilters
        category={category}
        gradeTopOnly={gradeTopOnly}
        onCategory={setCategory}
        onGradeTopOnly={() => setGradeTopOnly((on) => !on)}
      />
      {rows.length === 0 ? (
        <div className="flex min-h-0 flex-1 items-center rounded-lg bg-card">
          <EmptyState title="Nothing to plot" description="No featured props match these filters." />
        </div>
      ) : (
        <EdgeRadarView
          league={league}
          rows={rows}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onOpen={(playerId) => {
            const stat = rows.find((row) => row.player.id === playerId)?.player.prop?.stat;
            router.push(withBroadcastPalette(routes.broadcastPlayers(league, { playerId, date, stat }), palette));
          }}
        />
      )}
    </div>
  );
}
