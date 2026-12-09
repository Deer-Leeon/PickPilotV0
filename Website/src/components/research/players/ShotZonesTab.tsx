"use client";

import { useState } from "react";
import type { BroadcastPropPlayer, CourtZoneId } from "@/lib/research/broadcast/broadcastProps";
import type { PropCategory } from "@/lib/research/broadcast/propQueue";
import { CourtCompareStage } from "./CourtCompareStage";
import { CourtDeltaPanel } from "./CourtDeltaPanel";

type CourtStat = Exclude<PropCategory, "ALL">;

/** The half-court for the player in front, his compare partner layered on, and the difference between them. */
export function ShotZonesTab({
  league,
  player,
  partner,
  stat,
  onStat,
  onSwap,
  onClearPartner,
  onShowLog,
}: {
  league: string;
  player: BroadcastPropPlayer;
  partner: BroadcastPropPlayer | null;
  stat: CourtStat | null;
  onStat: (stat: CourtStat) => void;
  onSwap: () => void;
  onClearPartner: () => void;
  onShowLog: () => void;
}) {
  const [zone, setZone] = useState<CourtZoneId | null>(null);
  return (
    <div className="@container">
      <div className="flex flex-col gap-3 @xl:flex-row @xl:items-start">
        <CourtCompareStage playerA={player} playerB={partner} stat={stat} zone={zone} onZone={setZone} onStat={onStat} />
        <CourtDeltaPanel
          league={league}
          playerA={player}
          playerB={partner}
          zone={zone}
          onZone={setZone}
          onSwap={onSwap}
          onClearB={onClearPartner}
          onShowLog={onShowLog}
        />
      </div>
    </div>
  );
}
