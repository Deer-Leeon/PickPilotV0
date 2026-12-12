"use client";

import { useState } from "react";
import type { SimilarPlayerComp } from "@/data/types";
import type { BroadcastPropPlayer, CourtZoneId } from "@/lib/research/broadcast/broadcastProps";
import type { PropCategory } from "@/lib/research/broadcast/propQueue";
import type { OwnPointsGame } from "@/lib/research/similar";
import { CourtCompareStage } from "./CourtCompareStage";
import { CourtDeltaPanel } from "./CourtDeltaPanel";
import { OwnPoints } from "./OwnPoints";
import { SimilarDefense } from "./SimilarDefense";
import { ZoneReadPanel } from "./ZoneReadPanel";

type CourtStat = Exclude<PropCategory, "ALL">;

/** The half-court for the player in front, his compare partner layered on, and the difference between them. */
export function ShotZonesTab({
  league,
  player,
  partner,
  stat,
  onStat,
  onSwap,
  onShowLog,
  expected = false,
  defense,
}: {
  league: string;
  player: BroadcastPropPlayer;
  partner: BroadcastPropPlayer | null;
  stat: CourtStat | null;
  onStat: (stat: CourtStat) => void;
  onSwap: () => void;
  onShowLog: () => void;
  /** The player across from him comes from a lineup that is still expected. */
  expected?: boolean;
  /** Points comps against tonight's opponent, and his own points line. Absent until his research has loaded. */
  defense: {
    comps: readonly SimilarPlayerComp[];
    group: string;
    opponent: string;
    /** Null when he has no points line. */
    own: { games: readonly OwnPointsGame[]; line: number; name: string } | null;
  } | null;
}) {
  const [zone, setZone] = useState<CourtZoneId | null>(null);
  const [hovered, setHovered] = useState<CourtZoneId | null>(null);
  // A click on the zone already chosen clears it. Hover on the side list only previews.
  const pickZone = (next: CourtZoneId) => {
    setHovered(null);
    setZone((current) => (current === next ? null : next));
  };
  const shown = hovered ?? zone;
  return (
    <div className="@container">
      <div className="flex flex-col gap-3 @xl:flex-row @xl:items-stretch">
        <CourtCompareStage playerA={player} playerB={partner} stat={stat} zone={shown} onZone={pickZone} onStat={onStat} />
        {partner ? (
          <CourtDeltaPanel
            league={league}
            playerA={player}
            playerB={partner}
            zone={shown}
            onZone={pickZone}
            onHover={setHovered}
            onSwap={onSwap}
            onShowLog={onShowLog}
            expected={expected}
          />
        ) : (
          <ZoneReadPanel player={player} zone={shown} onZone={pickZone} onHover={setHovered} onShowLog={onShowLog} />
        )}
      </div>
      {defense ? (
        <div className="mt-6 flex w-full flex-col gap-8 @xl:flex-row @xl:items-start @xl:gap-12">
          <SimilarDefense comps={defense.comps} group={defense.group} opponent={defense.opponent} />
          {defense.own ? <OwnPoints games={defense.own.games} line={defense.own.line} name={defense.own.name} /> : null}
        </div>
      ) : null}
    </div>
  );
}
