"use client";

import type { PointerEvent } from "react";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { touchClass, usePhoneLook } from "@/components/ui/phoneLook";
import { cn } from "@/lib/cn";
import { openPlayerClick } from "@/lib/openPlayerClick";
import { formatSigned } from "@/lib/format";
import type { BroadcastPropPlayer, CourtZoneId } from "@/lib/research/broadcast/broadcastProps";
import { expectedLineup } from "@/lib/research/expectedLineup";
import { COURT_ZONES } from "@/lib/research/zones";
import { OverButton, SwapAcross } from "./CourtDeltaActions";
import { CourtDeltaStats } from "./CourtDeltaStats";

/** Player A against player B, from the shares and logs already loaded. */
export function CourtDeltaPanel({
  league,
  playerA,
  playerB,
  zoneDomId,
  onHover,
  onSwap,
  swapHref,
  onShowLog,
  showLogHref,
  expected = false,
}: {
  league: string;
  playerA: BroadcastPropPlayer | null;
  playerB: BroadcastPropPlayer;
  /** The radio for that zone. */
  zoneDomId: (zone: CourtZoneId) => string;
  onHover: (zone: CourtZoneId | null) => void;
  onSwap: () => void;
  /** The partner's page. */
  swapHref: string;
  onShowLog: () => void;
  /** The game log on this page. */
  showLogHref: string;
  /** The lineup across from him is still expected, not locked. */
  expected?: boolean;
}) {
  const zones = COURT_ZONES.flatMap((item) => {
    const left = playerA?.zones.find((entry) => entry.zone === item.id);
    const right = playerB.zones.find((entry) => entry.zone === item.id);
    if (left?.share === undefined || right?.share === undefined) return [];
    return [{ ...item, delta: left.share - right.share, rankA: left.oppRank, rankB: right.oppRank }];
  });
  const words = expectedLineup(expected ? "projected" : "confirmed");
  const touch = touchClass(usePhoneLook(), "max-sm:min-h-11");
  // A tap also fires the pointer's enter and leave, so only a mouse previews a zone by hovering.
  const preview = (next: CourtZoneId | null) => (event: PointerEvent) => {
    if (event.pointerType === "mouse") onHover(next);
  };

  return (
    <aside className={cn("@container/delta flex w-full min-w-0 flex-col rounded-lg @xl:w-auto @xl:shrink-0 @xl:grow @xl:basis-[20rem]", words ? "bg-inset" : "bg-card")}>
      <div className="flex flex-1 flex-col p-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-caption text-fg-muted">{words ? words.matchup : "Head to head"}</p>
            {words ? <p className="text-caption text-fg-muted">{words.note}</p> : null}
          </div>
          <SwapAcross href={swapHref} onSwap={onSwap} />
        </div>
        <div className="mt-3 grid max-w-lg grid-cols-2 gap-3">
          <Face player={playerA} slot="A" />
          <Face player={playerB} slot="B" />
        </div>
        <div className="mt-3 grid flex-1 content-start gap-y-3">
          <div className="space-y-1">
            {zones.map((item) => (
              <label
                key={item.id}
                htmlFor={zoneDomId(item.id)}
                data-zone-pick={item.id}
                data-zone-hit={item.id}
                data-hit-tone="tint"
                onPointerEnter={preview(item.id)}
                onPointerLeave={preview(null)}
                className={cn("grid w-full cursor-pointer grid-cols-[6.5rem_minmax(0,1fr)_2.75rem] items-center gap-2 rounded px-1 py-1 text-caption", touch)}
              >
                <span className="truncate text-left text-fg-muted">{item.label}</span>
                <DeltaBar delta={item.delta} />
                <span className={cn("text-right tabular-nums", item.delta > 0 ? "text-away" : item.delta < 0 ? "text-good-fg" : "text-fg-muted")}>{formatSigned(item.delta, 0)}%</span>
              </label>
            ))}
            {playerA
              ? zones.map((item, index) => (
                  <ZoneReadout key={item.id} zone={item} playerA={playerA} playerB={playerB} domId={item.id} first={index === 0} />
                ))
              : null}
          </div>
          {playerA ? <CourtDeltaStats playerA={playerA} playerB={playerB} /> : null}
        </div>
      </div>
      <div className="mt-auto grid shrink-0 grid-cols-2 gap-2 p-3 pt-0 @min-[24rem]/delta:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
        {playerA ? <OverButton league={league} player={playerA} slot="A" /> : <span />}
        <OverButton league={league} player={playerB} slot="B" />
        <a
          href={showLogHref}
          onClick={(event) => openPlayerClick(event, onShowLog)}
          className={cn("col-span-2 rounded-lg bg-tint px-3 py-2 text-center text-label text-fg-muted hover:text-fg @min-[24rem]/delta:col-span-1", touch)}
        >
          Show game log
        </a>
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
  domId,
  first,
}: {
  zone: { label: string; rankA: number | null; rankB: number | null };
  playerA: BroadcastPropPlayer;
  playerB: BroadcastPropPlayer;
  domId: string;
  first: boolean;
}) {
  const sides = [
    zone.rankA !== null ? `A vs ${playerA.opponentAbbr} #${zone.rankA}` : null,
    zone.rankB !== null ? `B vs ${playerB.opponentAbbr} #${zone.rankB}` : null,
  ].filter(Boolean);
  return (
    <p data-zone-read={domId} data-zone-default={first ? "" : undefined} className="px-1 pt-1 text-caption text-fg-muted">
      {[zone.label, ...sides].join(" · ")}
    </p>
  );
}
