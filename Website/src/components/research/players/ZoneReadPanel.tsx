"use client";

import { touchClass, usePhoneLook } from "@/components/ui/phoneLook";
import { cn } from "@/lib/cn";
import { openPlayerClick } from "@/lib/openPlayerClick";
import type { BroadcastPropPlayer, CourtZoneId } from "@/lib/research/broadcast/broadcastProps";
import { zoneReading } from "@/lib/research/zoneReading";
import { zoneRows } from "@/lib/research/zones";
import { ZoneList } from "./ZoneList";

/** Where he shoots, and how tonight's defense ranks those zones, when no one is lined up across from him. */
export function ZoneReadPanel({
  player,
  zoneDomId,
  onHover,
  onShowLog,
  showLogHref,
}: {
  player: BroadcastPropPlayer;
  zoneDomId: (zone: CourtZoneId) => string;
  onHover: (zone: CourtZoneId | null) => void;
  onShowLog: () => void;
  showLogHref: string;
}) {
  const sentence = zoneReading(player.zones, player.opponentAbbr);
  const rows = zoneRows(player.zones);
  const touch = touchClass(usePhoneLook(), "max-sm:min-h-11");
  return (
    <aside className="flex w-full min-w-0 flex-col rounded-lg bg-card @xl:w-auto @xl:shrink-0 @xl:grow @xl:basis-[20rem]">
      <div className="flex-1 p-3">
        <p className="text-caption text-fg-muted">Where he shoots</p>
        <p className="mt-3 text-label text-fg">{sentence}</p>
        {rows.length > 0 ? (
          <ZoneList
            className="mt-3"
            rows={rows}
            comparing={false}
            opponentAbbr={player.opponentAbbr}
            zoneDomId={zoneDomId}
            onHover={onHover}
          />
        ) : null}
      </div>
      <div className="mt-auto flex shrink-0 flex-col gap-2 p-3 pt-0">
        <a href={showLogHref} onClick={(event) => openPlayerClick(event, onShowLog)} className={cn("w-full rounded-lg bg-tint px-3 py-2 text-center text-label text-fg-muted hover:text-fg", touch)}>
          Show game log
        </a>
      </div>
    </aside>
  );
}
