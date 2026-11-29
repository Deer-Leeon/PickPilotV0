"use client";

import { cn } from "@/lib/cn";
import type { BroadcastPropPlayer, CourtZoneId } from "./broadcastProps";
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
    <section className="flex min-h-72 min-w-0 flex-1 flex-col rounded-lg border border-[#1F2633] bg-[#0E1117]">
      <header className="flex shrink-0 flex-wrap items-center gap-3 px-3 py-2">
        <div className="flex flex-wrap items-center gap-3 font-mono text-[10px]">
          {playerA ? <span className="text-amber-300">● Player A ({playerA.teamAbbr})</span> : null}
          {playerB ? <span className="text-emerald-300">● Player B ({playerB.teamAbbr})</span> : null}
        </div>
        <div className="ml-auto flex gap-1 overflow-x-auto">
          {STATS.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={stat === item}
              onClick={() => onStat(item)}
              className={cn("shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px]", stat === item ? "bg-amber-500/20 text-amber-100" : "text-warm-muted hover:text-warm")}
            >
              {item === "RA" ? "R+A" : item}
            </button>
          ))}
        </div>
      </header>
      <div className="relative min-h-0 flex-1 overflow-hidden px-2 pb-2">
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
          <p className="grid h-full place-items-center text-sm text-warm-muted">No player posted.</p>
        )}
      </div>
    </section>
  );
}
