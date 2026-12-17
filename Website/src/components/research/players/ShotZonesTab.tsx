"use client";

import { useId, useState, type MouseEvent } from "react";
import type { SimilarPlayerComp } from "@/data/types";
import type { BroadcastPropPlayer, CourtZoneId } from "@/lib/research/broadcast/broadcastProps";
import type { PropCategory } from "@/lib/research/broadcast/propQueue";
import type { OwnPointsGame } from "@/lib/research/similar";
import { COURT_ZONES } from "@/lib/research/zones";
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
  statHref,
  onSwap,
  swapHref,
  onShowLog,
  showLogHref,
  onOpenPlayer,
  expected = false,
  defense,
}: {
  league: string;
  player: BroadcastPropPlayer;
  partner: BroadcastPropPlayer | null;
  stat: CourtStat | null;
  onStat: (stat: CourtStat) => void;
  statHref: (stat: CourtStat) => string;
  onSwap: () => void;
  swapHref: string;
  onShowLog: () => void;
  showLogHref: string;
  /** A similar player, on the night he played. */
  onOpenPlayer: (playerId: string, date: string) => void;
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
  const uid = useId().replace(/:/g, "");
  const zoneDomId = (zone: CourtZoneId) => `${uid}-${zone}`;
  const [hovered, setHovered] = useState<CourtZoneId | null>(null);
  // A second click on the chosen zone clears it. A court path is not a label, so it checks the radio itself.
  const pick = (event: MouseEvent<HTMLDivElement>) => {
    const node = (event.target as Element).closest("[data-zone-pick]");
    if (!node || !event.currentTarget.contains(node)) return;
    const id = node.getAttribute("data-zone-pick");
    const input = event.currentTarget.querySelector<HTMLInputElement>(`input[data-zone="${id}"]`);
    if (!input) return;
    if (input.checked) {
      event.preventDefault();
      event.currentTarget.querySelector<HTMLInputElement>("input[data-zone-clear]")?.click();
      return;
    }
    if (node.tagName.toLowerCase() === "path") input.click();
  };
  return (
    <div className="@container" data-shot-zones="" data-hover={hovered ?? undefined} onClick={pick}>
      <input type="radio" name={uid} data-zone-clear="" defaultChecked className="sr-only" />
      {COURT_ZONES.map((item) => (
        <input key={item.id} id={zoneDomId(item.id)} type="radio" name={uid} data-zone={item.id} className="sr-only" />
      ))}
      <div className="flex flex-col gap-3 @xl:flex-row @xl:items-stretch">
        <CourtCompareStage playerA={player} playerB={partner} stat={stat} zoneDomId={zoneDomId} onStat={onStat} statHref={statHref} />
        {partner ? (
          <CourtDeltaPanel
            league={league}
            playerA={player}
            playerB={partner}
            zoneDomId={zoneDomId}
            onHover={setHovered}
            onSwap={onSwap}
            swapHref={swapHref}
            onShowLog={onShowLog}
            showLogHref={showLogHref}
            expected={expected}
          />
        ) : (
          <ZoneReadPanel player={player} zoneDomId={zoneDomId} onHover={setHovered} onShowLog={onShowLog} showLogHref={showLogHref} />
        )}
      </div>
      {defense ? (
        <div className="mt-6 flex w-full flex-col gap-8 @xl:flex-row @xl:items-start @xl:gap-12">
          <SimilarDefense league={league} comps={defense.comps} group={defense.group} opponent={defense.opponent} onOpen={onOpenPlayer} />
          {defense.own ? <OwnPoints games={defense.own.games} line={defense.own.line} name={defense.own.name} /> : null}
        </div>
      ) : null}
    </div>
  );
}
