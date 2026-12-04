"use client";

import { cn } from "@/lib/cn";
import type { BroadcastPropPlayer, CourtZoneId } from "@/lib/research/broadcast/broadcastProps";
import { SpatialCourt } from "./SpatialCourt";

const STATS = ["PTS", "REB", "AST", "3PM", "RA"] as const;
type CourtStat = (typeof STATS)[number];

/** The half-court for player A, with player B layered on when chosen. */
export function CourtCompareStage({
  playerA,
  playerB,
  stat,
  zone,
  onZone,
  onStat,
}: {
  playerA: BroadcastPropPlayer | null;
  playerB: BroadcastPropPlayer | null;
  stat: CourtStat;
  zone: CourtZoneId | null;
  onZone: (zone: CourtZoneId | null) => void;
  onStat: (stat: CourtStat) => void;
}) {
  return (
    <section className="flex min-w-0 flex-col rounded-lg bg-card @5xl:min-h-72 @5xl:flex-1">
      <header className="flex shrink-0 flex-wrap items-center gap-3 px-3 py-2">
        <div className="flex flex-wrap items-center gap-3 text-caption">
          {playerA ? <span className="text-away">● Player A ({playerA.teamAbbr})</span> : null}
          {playerB ? <span className="text-good-fg">● Player B ({playerB.teamAbbr})</span> : null}
        </div>
        <div className="ml-auto flex flex-wrap gap-1">
          {STATS.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={stat === item}
              onClick={() => onStat(item)}
              className={cn("min-h-8 shrink-0 rounded-full px-2 py-1.5 text-caption sm:min-h-0 sm:py-0.5", stat === item ? "bg-accent-soft text-accent-fg" : "text-fg-muted hover:text-fg")}
            >
              {item === "RA" ? "R+A" : item}
            </button>
          ))}
        </div>
      </header>
      <div className="relative aspect-[500/470] w-full overflow-hidden px-2 pb-2 @5xl:aspect-auto @5xl:min-h-0 @5xl:flex-1">
        {playerA ? (
          <SpatialCourt
            zones={playerA.zones}
            partnerZones={playerB ? playerB.zones : null}
            teamAbbr={playerA.teamAbbr}
            opponentAbbr={playerA.opponentAbbr}
            selected={zone}
            hovered={zone}
            onSelect={onZone}
            onHover={onZone}
          />
        ) : (
          <p className="grid h-full place-items-center text-body text-fg-muted">No player posted.</p>
        )}
      </div>
    </section>
  );
}
