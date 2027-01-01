"use client";

import { touchClass, usePhoneLook } from "@/components/ui/phoneLook";
import { cn } from "@/lib/cn";
import { openPlayerClick } from "@/lib/openPlayerClick";
import type { BroadcastPropPlayer, CourtZoneId } from "@/lib/research/broadcast/broadcastProps";
import { zoneRows } from "@/lib/research/zones";
import { SpatialCourt } from "./SpatialCourt";
import { ZoneList } from "./ZoneList";

const STATS = ["PTS", "REB", "AST", "3PM", "RA"] as const;
export type CourtStat = (typeof STATS)[number];

export function isCourtStat(stat: string | null | undefined): stat is CourtStat {
  return (STATS as readonly string[]).includes(stat ?? "");
}

/** The half-court for player A, with player B layered on when chosen. A narrow stage lists the zones under the court. */
export function CourtCompareStage({
  playerA,
  playerB,
  stat,
  zoneDomId,
  onStat,
  statHref,
}: {
  playerA: BroadcastPropPlayer | null;
  playerB: BroadcastPropPlayer | null;
  stat: CourtStat | null;
  /** The radio for that zone, so a click selects it before the handler attaches. */
  zoneDomId: (zone: CourtZoneId) => string;
  onStat: (stat: CourtStat) => void;
  /** The address for that court stat. */
  statHref: (stat: CourtStat) => string;
}) {
  const touch = touchClass(usePhoneLook(), "max-sm:min-h-11 max-sm:px-3");
  return (
    <section className="@container/stage flex w-full min-w-0 max-w-[30rem] grow-0 flex-col self-start rounded-lg bg-card @xl:w-[30rem] @xl:shrink @xl:basis-[30rem]">
      <header className="flex shrink-0 flex-wrap items-center gap-3 px-3 py-2">
        <div className="flex flex-wrap items-center gap-3 text-caption text-fg-muted">
          {playerA ? <span>{playerA.teamAbbr} zones</span> : null}
          {playerB ? <span>B is {playerB.name}</span> : null}
        </div>
        <div className="ml-auto flex flex-wrap gap-1">
          {STATS.map((item) => (
            <a
              key={item}
              href={statHref(item)}
              aria-current={stat === item ? "true" : undefined}
              onClick={(event) => openPlayerClick(event, () => onStat(item))}
              className={cn(
                "min-h-8 shrink-0 rounded-full px-2 py-1.5 text-caption sm:min-h-0 sm:py-0.5",
                touch,
                stat === item ? "bg-accent-soft text-accent-fg" : "text-fg-muted hover:text-fg",
              )}
            >
              {item === "RA" ? "R+A" : item}
            </a>
          ))}
        </div>
      </header>
      <div className="relative aspect-[500/470] w-full overflow-hidden px-2 pb-2">
        {playerA ? (
          <SpatialCourt
            zones={playerA.zones}
            partnerZones={playerB ? playerB.zones : null}
            teamAbbr={playerA.teamAbbr}
            opponentAbbr={playerA.opponentAbbr}
            zoneDomId={zoneDomId}
          />
        ) : (
          <p className="grid h-full place-items-center text-body text-fg-muted">No player posted.</p>
        )}
      </div>
      {playerA && playerB ? (
        <ZoneList
          className="@md/stage:hidden"
          rows={zoneRows(playerA.zones, playerB.zones)}
          comparing
          opponentAbbr={playerA.opponentAbbr}
          zoneDomId={zoneDomId}
        />
      ) : null}
    </section>
  );
}
