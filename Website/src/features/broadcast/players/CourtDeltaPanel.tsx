"use client";

import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { cn } from "@/lib/cn";
import { formatPercent } from "@/lib/format";
import { formatOdds } from "@/lib/research/odds";
import { STAT_FAMILIES } from "@/lib/research/stats";
import { propLeg } from "@/features/slip/legs";
import { useSlip } from "@/features/slip/useSlip";
import type { BroadcastPropPlayer, CourtZoneId } from "@/lib/research/broadcast/broadcastProps";
import { sliceAverage } from "@/lib/research/broadcast/propLog";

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
  const zones = playerB ? ZONES.flatMap((item) => {
    const left = playerA?.zones.find((entry) => entry.zone === item.id);
    const right = playerB.zones.find((entry) => entry.zone === item.id);
    if (left?.share === undefined || right?.share === undefined) return [];
    return [{ ...item, delta: left.share - right.share, rankA: left.oppRank, rankB: right.oppRank }];
  }) : [];
  const focus = zones.find((item) => item.id === zone) ?? zones[0] ?? null;
  const rows = playerA && playerB ? statRows(playerA, playerB) : [];

  return (
    <aside className="flex w-full flex-col rounded-lg bg-card @5xl:h-full @5xl:min-h-0 @5xl:w-[340px]">
      <div className="p-3 @5xl:min-h-0 @5xl:flex-1 @5xl:overflow-y-auto">
        <div className="flex items-center justify-between gap-2">
          <p className="text-caption text-fg-muted">Player A vs Player B · Delta</p>
          <div className="flex shrink-0 gap-2">
            <button type="button" onClick={onSwap} disabled={!playerB} className="text-caption text-fg-muted hover:text-fg disabled:opacity-40">⇄ Swap</button>
            <button type="button" onClick={onClearB} disabled={!playerB} className="text-caption text-fg-muted hover:text-fg disabled:opacity-40">× Clear B</button>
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
                  "grid w-full grid-cols-[6.5rem_minmax(0,1fr)_3rem] items-center gap-2 rounded px-1 py-1 text-caption",
                  zone === item.id && "bg-tint",
                )}
              >
                <span className="truncate text-left text-fg-muted">{item.label}</span>
                <DeltaBar delta={item.delta} />
                <span className={cn("text-right tabular-nums", item.delta > 0 ? "text-away" : item.delta < 0 ? "text-good-fg" : "text-fg-muted")}>{signed(item.delta, 0)}%</span>
              </button>
            ))}
            {focus && playerA ? <ZoneReadout zone={focus} playerA={playerA} playerB={playerB} /> : null}
          </div>
        ) : null}
        {rows.length > 0 ? (
          <div className="mt-4 font-mono text-label tabular-nums">
            <div className="grid grid-cols-4 py-1 text-caption text-fg-muted">
              <span className="px-2" />
              <span className="px-2 text-right">A</span>
              <span className="px-2 text-right">B</span>
              <span className="px-2 text-right">Δ</span>
            </div>
            {rows.map((row) => (
              <div key={row.label} className="grid grid-cols-4 py-1.5 text-fg">
                <span className="px-2 text-fg-muted">{row.label}</span>
                <span className="px-2 text-right text-away">{row.a}</span>
                <span className="px-2 text-right text-good-pale">{row.b}</span>
                <span className="px-2 text-right text-fg">{row.delta}</span>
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
        <button type="button" onClick={onShowLog} className="w-full rounded-lg bg-tint px-3 py-2 text-label text-fg-muted hover:text-fg">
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
        "rounded-full px-2 py-1.5 text-caption font-semibold",
        saved
          ? slot === "A" ? "bg-away text-selected-fg" : "bg-good text-on-good"
          : slot === "A" ? "bg-away/15 text-away" : "bg-good/15 text-good-pale",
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
      label: "Line",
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
  return <p className="px-1 pt-1 text-caption text-fg-muted">{[zone.label, ...sides].join(" · ")}</p>;
}

function signed(value: number, digits: number): string {
  const text = value.toFixed(digits);
  return value > 0 ? `+${text}` : text;
}
