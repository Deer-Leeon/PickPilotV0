"use client";

import type { EdgeProp } from "@/lib/research/broadcast/propQueue";
import { PropEdgeMatrix } from "./PropEdgeMatrix";
import { PropEdgeRadar } from "./PropEdgeRadar";

/** The Edge Radar plot above its sortable table. Both choose the same player. */
export function EdgeRadarView({
  league,
  rows,
  selectedId,
  onSelect,
  onOpen,
}: {
  league: string;
  rows: readonly EdgeProp[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onOpen: (id: string) => void;
}) {
  return (
    <div className="flex flex-col gap-3 @3xl:min-h-0 @3xl:flex-1">
      <PropEdgeRadar rows={rows} selectedId={selectedId} onSelect={onSelect} />
      <PropEdgeMatrix league={league} rows={rows} selectedId={selectedId} onSelect={onSelect} onOpen={onOpen} />
    </div>
  );
}
