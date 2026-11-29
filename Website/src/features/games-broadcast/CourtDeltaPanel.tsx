"use client";

import Link from "next/link";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { cn } from "@/lib/cn";
import { formatPercent } from "@/lib/format";
import { formatOdds } from "@/lib/research/odds";
import { STAT_FAMILIES } from "@/lib/research/stats";
import { propLeg } from "@/features/slip/legs";
import { useSlip } from "@/features/slip/useSlip";
import { routes } from "@/lib/routes";
import type { BroadcastPropPlayer, CourtZoneId } from "./broadcastProps";
import { sliceAverage } from "./propLog";

const ZONES: { id: CourtZoneId; label: string }[] = [
  { id: "atb3", label: "Above the Break" },
  { id: "paint", label: "Paint" },
  { id: "rc3", label: "Right Corner 3" },
  { id: "lc3", label: "Left Corner 3" },
  { id: "mid", label: "Mid-Range" },
];

/** Player A against player B, from the shares and logs already loaded. */
export function CourtDeltaPanel({
  league,
  playerA,
  playerB,
  zone,
  onZone,
  onSwap,
  onClearB,
  onOpenStudio,
}: {
  league: string;
  playerA: BroadcastPropPlayer | null;
  playerB: BroadcastPropPlayer | null;
  zone: CourtZoneId | null;
  onZone: (zone: CourtZoneId | null) => void;
  onSwap: () => void;
  onClearB: () => void;
  onOpenStudio: () => void;
}) {
  const zones = playerB ? ZONES.flatMap((item) => {
    const left = playerA?.zones.find((entry) => entry.zone === item.id);
    const right = playerB.zones.find((entry) => entry.zone === item.id);
    if (left?.share === undefined || right?.share === undefined) return [];
    return [{ ...item, delta: left.share - right.share, rankA: left.oppRank, rankB: right.oppRank }];
  }) : [];
  const focus = zones.find((item) => item.id === zone) ?? zones[0] ?? null;
  const rows = playerA && playerB ? statRows(playerA, playerB) : [];

  return (
    <aside className="flex h-full min-h-0 w-full flex-col rounded-lg border border-[#1F2633] bg-[#0E1117] lg:w-[340px]">
      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        <div className="flex items-center justify-between gap-2">
          <p className="font-mono text-[10px] tracking-[0.14em] text-warm-muted uppercase">Player A vs Player B · Delta</p>
          <div className="flex shrink-0 gap-2">
            <button type="button" onClick={onSwap} disabled={!playerB} className="font-mono text-[10px] text-warm-muted hover:text-warm disabled:opacity-40">⇄ Swap</button>
            <button type="button" onClick={onClearB} disabled={!playerB} className="font-mono text-[10px] text-warm-muted hover:text-warm disabled:opacity-40">× Clear B</button>
          </div>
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
                onMouseEnter={() => onZone(item.id)}
                onMouseLeave={() => onZone(null)}
                className={cn(
                  "grid w-full grid-cols-[6.5rem_minmax(0,1fr)_3rem] items-center gap-2 rounded px-1 py-1 font-mono text-[10px]",
                  zone === item.id && "bg-white/[0.06]",
                )}
              >
                <span className="truncate text-left text-warm-muted">{item.label}</span>
                <DeltaBar delta={item.delta} />
                <span className={cn("text-right tabular-nums", item.delta > 0 ? "text-amber-300" : item.delta < 0 ? "text-emerald-300" : "text-warm-muted")}>{signed(item.delta, 0)}%</span>
              </button>
            ))}
            {focus && playerA ? <ZoneReadout zone={focus} playerA={playerA} playerB={playerB} /> : null}
          </div>
        ) : null}
        {rows.length > 0 ? (
          <div className="mt-4 divide-y divide-white/[0.06] font-mono text-[11px] tabular-nums">
            <div className="grid grid-cols-4 py-1 text-[10px] tracking-[0.12em] text-warm-muted uppercase">
              <span className="px-2" />
              <span className="px-2 text-right">A</span>
              <span className="px-2 text-right">B</span>
              <span className="px-2 text-right">Δ</span>
            </div>
            {rows.map((row) => (
              <div key={row.label} className="grid grid-cols-4 py-1.5 text-warm">
                <span className="px-2 text-warm-muted">{row.label}</span>
                <span className="px-2 text-right text-amber-100">{row.a}</span>
                <span className="px-2 text-right text-emerald-100">{row.b}</span>
                <span className="px-2 text-right text-white">{row.delta}</span>
              </div>
            ))}
          </div>
        ) : null}
      </div>
      <div className="flex shrink-0 flex-col gap-2 p-3 pt-0">
        <div className="grid grid-cols-2 gap-2">
          {playerA ? <OverButton league={league} player={playerA} slot="A" /> : <span />}
          {playerB ? <OverButton league={league} player={playerB} slot="B" /> : <span />}
        </div>
        <button type="button" onClick={onOpenStudio} className="w-full rounded-lg bg-white/5 px-3 py-2 text-xs text-warm-muted hover:text-warm">
          Open Game Logs in Prop Studio →
        </button>
        <Link href={routes.broadcast(league)} className="text-center text-xs text-warm-muted hover:text-warm">← Back to Map</Link>
      </div>
    </aside>
  );
}

function Face({ player, slot }: { player: BroadcastPropPlayer | null; slot: "A" | "B" }) {
  if (!player) return <p className="min-w-0 flex-1 text-[11px] text-warm-muted">No player {slot}</p>;
  return (
    <div className="flex min-w-0 flex-1 items-center gap-1.5">
      <PlayerAvatar name={player.name} headshotKey={player.headshotKey} className={cn("size-9", slot === "A" ? "ring-2 ring-amber-400" : "ring-2 ring-emerald-400")} />
      <span className="min-w-0">
        <span className="block text-xs font-medium text-white">{player.name} ({slot})</span>
        <span className="block truncate font-mono text-[10px] text-warm-muted">{player.teamAbbr}</span>
      </span>
    </div>
  );
}

function DeltaBar({ delta }: { delta: number }) {
  const width = `${Math.min(50, Math.abs(delta) / 2)}%`;
  return (
    <span className="relative h-1.5 rounded-full bg-white/5">
      <span className="absolute top-0 left-1/2 h-full w-px bg-white/25" />
      {delta !== 0 ? (
        <span className={cn("absolute top-0 h-full rounded-full", delta > 0 ? "bg-amber-400" : "bg-emerald-400")} style={delta > 0 ? { right: "50%", width } : { left: "50%", width }} />
      ) : null}
    </span>
  );
}

function OverButton({ league, player, slot }: { league: string; player: BroadcastPropPlayer; slot: "A" | "B" }) {
  const { legs, toggle } = useSlip();
  const prop = player.prop;
  if (!prop || prop.overPrice === 0) return null;
  const leg = propLeg({
    league,
    playerId: player.id,
    playerName: player.name,
    stat: prop.stat,
    line: prop.line,
    side: "over",
    price: prop.overPrice,
    book: prop.overBook,
    matchup: `${player.isHome ? "vs" : "@"} ${player.opponentAbbr}`,
    hits: player.hits?.hits,
    sample: player.hits?.total,
  });
  const saved = legs.some((item) => item.id === leg.id);
  return (
    <button
      type="button"
      aria-pressed={saved}
      onClick={() => toggle(leg)}
      className={cn(
        "rounded-full px-2 py-1.5 font-mono text-[10px] font-semibold",
        saved
          ? slot === "A" ? "bg-amber-400 text-black" : "bg-emerald-400 text-black"
          : slot === "A" ? "bg-amber-400/15 text-amber-200" : "bg-emerald-400/15 text-emerald-200",
      )}
    >
      {slot}: OVER {prop.line} ({formatOdds(prop.overPrice)}){saved ? " ✓" : ""}
    </button>
  );
}

function statRows(a: BroadcastPropPlayer, b: BroadcastPropPlayer): { label: string; a: string; b: string; delta: string }[] {
  const rows: { label: string; a: string; b: string; delta: string }[] = [];
  (["pts", "reb", "ast"] as const).forEach((key) => {
    const left = sliceAverage(a.log.map((game) => game[key]));
    const right = sliceAverage(b.log.map((game) => game[key]));
    if (left === null || right === null) return;
    rows.push({ label: key.toUpperCase(), a: left.toFixed(1), b: right.toFixed(1), delta: signed(left - right, 1) });
  });
  if (a.prop && b.prop) {
    rows.push({
      label: "LINE",
      a: `O ${a.prop.line} ${STAT_FAMILIES[a.prop.stat].shortLabel}`,
      b: `O ${b.prop.line} ${STAT_FAMILIES[b.prop.stat].shortLabel}`,
      delta: a.prop.stat === b.prop.stat ? signed(a.prop.line - b.prop.line, 1) : "—",
    });
  }
  if (a.hits && b.hits && a.hits.total > 0 && b.hits.total > 0) {
    const left = a.hits.hits / a.hits.total;
    const right = b.hits.hits / b.hits.total;
    rows.push({
      label: "HIT",
      a: `${a.hits.hits}/${a.hits.total} (${formatPercent(left)})`,
      b: `${b.hits.hits}/${b.hits.total} (${formatPercent(right)})`,
      delta: signed((left - right) * 100, 1),
    });
  }
  return rows;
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
  return <p className="px-1 pt-1 font-mono text-[10px] text-warm-muted">{[zone.label, ...sides].join(" · ")}</p>;
}

function signed(value: number, digits: number): string {
  const text = value.toFixed(digits);
  return value > 0 ? `+${text}` : text;
}
