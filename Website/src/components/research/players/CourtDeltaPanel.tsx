"use client";

import type { PointerEvent } from "react";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { touchClass, usePhoneLook } from "@/components/ui/phoneLook";
import { cn } from "@/lib/cn";
import { formatSigned } from "@/lib/format";
import type { BroadcastPropPlayer, CourtZoneId } from "@/lib/research/broadcast/broadcastProps";
import { COURT_ZONES } from "@/lib/research/zones";
import { OverButton, SwapClear } from "./CourtDeltaActions";
import { CourtDeltaStats } from "./CourtDeltaStats";

/** Player A against player B, from the shares and logs already loaded. */
export function CourtDeltaPanel({
  league,
  playerA,
  playerB,
  zone,
  onZone,
  onSwap,
  onClearB,
  onShowLog,
}: {
  league: string;
  playerA: BroadcastPropPlayer | null;
  playerB: BroadcastPropPlayer | null;
  zone: CourtZoneId | null;
  onZone: (zone: CourtZoneId | null) => void;
  onSwap: () => void;
  onClearB: () => void;
  onShowLog: () => void;
}) {
  const zones = playerB ? COURT_ZONES.flatMap((item) => {
    const left = playerA?.zones.find((entry) => entry.zone === item.id);
    const right = playerB.zones.find((entry) => entry.zone === item.id);
    if (left?.share === undefined || right?.share === undefined) return [];
    return [{ ...item, delta: left.share - right.share, rankA: left.oppRank, rankB: right.oppRank }];
  }) : [];
  const focus = zones.find((item) => item.id === zone) ?? zones[0] ?? null;
  const touch = touchClass(usePhoneLook(), "max-sm:min-h-11");
  // A tap also fires the pointer's enter and leave, so only a mouse previews a zone by hovering.
  const preview = (next: CourtZoneId | null) => (event: PointerEvent) => {
    if (event.pointerType === "mouse") onZone(next);
  };

  return (
    <aside className="flex w-full shrink-0 flex-col rounded-lg bg-card @xl:w-80">
      <div className="p-3 @5xl:min-h-0 @5xl:flex-1 @5xl:overflow-y-auto">
        <div className="flex items-center justify-between gap-2">
          <p className="text-caption text-fg-muted">Player A vs Player B · Delta</p>
          <SwapClear hasB={!!playerB} onSwap={onSwap} onClearB={onClearB} />
        </div>
        <div className="mt-3 flex items-start gap-3">
          <Face player={playerA} slot="A" />
          <Face player={playerB} slot="B" />
        </div>
        {playerB ? (
          <div className="mt-4 space-y-1">
            {zones.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={zone === item.id}
                onPointerEnter={preview(item.id)}
                onPointerLeave={preview(null)}
                onClick={() => onZone(item.id)}
                className={cn(
                  "grid w-full grid-cols-[6.5rem_minmax(0,1fr)_3rem] items-center gap-2 rounded px-1 py-1 text-caption",
                  touch,
                  zone === item.id && "bg-tint",
                )}
              >
                <span className="truncate text-left text-fg-muted">{item.label}</span>
                <DeltaBar delta={item.delta} />
                <span className={cn("text-right tabular-nums", item.delta > 0 ? "text-away" : item.delta < 0 ? "text-good-fg" : "text-fg-muted")}>{formatSigned(item.delta, 0)}%</span>
              </button>
            ))}
            {focus && playerA ? <ZoneReadout zone={focus} playerA={playerA} playerB={playerB} /> : null}
          </div>
        ) : null}
        {playerA && playerB ? <CourtDeltaStats playerA={playerA} playerB={playerB} /> : null}
      </div>
      <div className="flex shrink-0 flex-col gap-2 p-3 pt-0">
        <div className="grid grid-cols-2 gap-2">
          {playerA ? <OverButton league={league} player={playerA} slot="A" /> : <span />}
          {playerB ? <OverButton league={league} player={playerB} slot="B" /> : <span />}
        </div>
        <button type="button" onClick={onShowLog} className={cn("w-full rounded-lg bg-tint px-3 py-2 text-label text-fg-muted hover:text-fg", touch)}>
          Show game log
        </button>
      </div>
    </aside>
  );
}

function Face({ player, slot }: { player: BroadcastPropPlayer | null; slot: "A" | "B" }) {
  if (!player) return <p className="min-w-0 flex-1 text-label text-fg-muted">No player {slot}</p>;
  return (
    <div className="flex min-w-0 flex-1 items-center gap-1.5">
      <PlayerAvatar name={player.name} headshotKey={player.headshotKey} className={cn("size-9", slot === "A" ? "ring-2 ring-away" : "ring-2 ring-good")} />
      <span className="min-w-0">
        <span className="block text-label font-medium text-fg">{player.name} ({slot})</span>
        <span className="block truncate text-caption text-fg-muted">{player.teamAbbr}</span>
      </span>
    </div>
  );
}

function DeltaBar({ delta }: { delta: number }) {
  const width = `${Math.min(50, Math.abs(delta) / 2)}%`;
  return (
    <span className="relative h-1.5 rounded-full bg-tint">
      <span className="absolute top-0 left-1/2 h-full w-px bg-control-hover" />
      {delta !== 0 ? (
        <span className={cn("absolute top-0 h-full rounded-full", delta > 0 ? "bg-away" : "bg-good")} style={delta > 0 ? { right: "50%", width } : { left: "50%", width }} />
      ) : null}
    </span>
  );
}

function ZoneReadout({
  zone,
  playerA,
  playerB,
}: {
  zone: { label: string; rankA: number | null; rankB: number | null };
  playerA: BroadcastPropPlayer;
  playerB: BroadcastPropPlayer;
}) {
  const sides = [
    zone.rankA !== null ? `A vs ${playerA.opponentAbbr} #${zone.rankA}` : null,
    zone.rankB !== null ? `B vs ${playerB.opponentAbbr} #${zone.rankB}` : null,
  ].filter(Boolean);
  return <p className="px-1 pt-1 text-caption text-fg-muted">{[zone.label, ...sides].join(" · ")}</p>;
}
