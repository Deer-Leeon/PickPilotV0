"use client";

import Link from "next/link";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { GradeBadge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { propLeg } from "@/features/slip/legs";
import { useSlip } from "@/features/slip/useSlip";
import { cn } from "@/lib/cn";
import { formatHitRate, computeHitRate } from "@/lib/research/hitRate";
import { formatOdds } from "@/lib/research/odds";
import { routes } from "@/lib/routes";
import type { BroadcastPropPlayer } from "./broadcastProps";
import { PropLogChart } from "./PropLogChart";
import { PropLogSummary } from "./PropLogSummary";
import { propLogBars, sliceAverage, type PropLogPart, type PropLogWindow } from "./propLog";

const PART_LABEL = { pts: "PTS", reb: "REB", ast: "AST", threes: "3PM" } as const;
const PART_SHADE = ["bg-emerald-300", "bg-emerald-500", "bg-emerald-700"] as const;

/** The selected player's log, line, and the two slip buttons. */
export function PropStage({
  league,
  player,
  window,
  onWindow,
  onStep,
}: {
  league: string;
  player: BroadcastPropPlayer | null;
  window: PropLogWindow;
  onWindow: (window: PropLogWindow) => void;
  onStep: (delta: number) => void;
}) {
  const prop = player?.prop ?? null;
  const bars = player && prop ? propLogBars(player.log, prop.stat, prop.line, window) : [];
  const rate = prop ? computeHitRate(bars.map((bar) => bar.total), prop.line) : null;
  const average = sliceAverage(bars.map((bar) => bar.total));
  const gap = average !== null && prop ? average - prop.line : null;
  const matchup = player ? `${player.teamAbbr} ${player.isHome ? "vs" : "@"} ${player.opponentAbbr}` : "";

  if (!player) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <EmptyState title="No player posted" description="The log appears once a rotation is on tonight's slate." />
      </div>
    );
  }

  const legend = bars[0] && bars[0].parts.length > 1 ? bars[0].parts : null;

  return (
    <div className="flex min-h-0 flex-1 flex-col p-3 lg:p-4">
      <div className="mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col justify-between gap-4 overflow-y-auto">
      <header className="flex flex-wrap items-center gap-3">
        <PlayerAvatar name={player.name} headshotKey={player.headshotKey} className="size-12" />
        <div className="min-w-0">
          <h2 className="truncate text-lg font-semibold text-white">
            {player.name} <span className="font-normal text-warm-muted">· {player.position} · {matchup}</span>
          </h2>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            {player.impactNote ? <span className="rounded-full bg-white/5 px-2 py-0.5 text-[11px] text-warm">{player.impactNote}</span> : null}
            {player.oppRank ? (
              <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] text-emerald-200">
                vs {player.opponentAbbr} #{player.oppRank.rank} {player.oppRank.label}
              </span>
            ) : null}
          </div>
        </div>
        <div className="ml-auto flex flex-wrap items-center justify-end gap-3">
          {average !== null && gap !== null ? (
            <p className="font-mono text-[11px] tabular-nums text-warm">
              {average.toFixed(1)} AVG
              <span className={cn("ml-1.5", gap > 0 ? "text-emerald-300" : gap < 0 ? "text-red-300/80" : "text-warm-muted")}>
                {gap > 0 ? `+${gap.toFixed(1)}` : gap.toFixed(1)}
              </span>
            </p>
          ) : null}
          {rate && rate.total > 0 ? (
            <p className="font-mono text-[11px] tabular-nums text-warm-muted">
              {rate.hits}/{rate.total} · {formatHitRate(rate)}
            </p>
          ) : null}
          <SegmentedControl
            label="Sample window"
            value={window}
            onChange={onWindow}
            options={[
              { value: "l5", label: "L5" },
              { value: "l10", label: "L10" },
              { value: "season", label: "Season" },
            ]}
          />
        </div>
      </header>
      <div className="flex flex-col gap-4">
        <div className="rounded-lg border border-[#1F2633] bg-[#0E1117] p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-[10px] tracking-[0.14em] text-warm-muted uppercase">Game log · {bars.length} games</p>
            {legend ? <ChartLegend parts={legend} /> : null}
          </div>
          {prop && bars.length > 0 ? (
            <PropLogChart bars={bars} line={prop.line} />
          ) : (
            <EmptyState title={prop ? "No games in this window" : "No prop posted"} description={prop ? "This sample has no completed games." : `${player.name} has no featured line tonight.`} />
          )}
        </div>
        {prop ? <PropLogSummary log={player.log} bars={bars} stat={prop.stat} line={prop.line} /> : null}
      </div>
      {prop ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#1F2633] bg-[#0E1117] px-3 py-2">
          <span className="font-mono text-sm tabular-nums text-white">
            {rate && rate.total > 0 ? `${formatHitRate(rate)} · ${rate.hits}/${rate.total}` : "—"}
          </span>
          <GradeBadge grade={prop.grade} />
          {prop.overPrice !== 0 ? <span className="font-mono text-[11px] text-warm-muted">{formatOdds(prop.overPrice)} {prop.overBook}</span> : null}
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <button type="button" aria-label="Previous player" onClick={() => onStep(-1)} className="px-2 text-warm-muted hover:text-warm">‹</button>
            <button type="button" aria-label="Next player" onClick={() => onStep(1)} className="px-2 text-warm-muted hover:text-warm">›</button>
            <SideButton league={league} player={player} side="over" />
            <SideButton league={league} player={player} side="under" />
            <Link href={routes.player(league, player.id, { stat: prop.stat })} className="px-2 text-xs text-warm-muted transition hover:text-warm">
              Full Player Page →
            </Link>
          </div>
        </div>
      ) : (
        <Link href={routes.player(league, player.id)} className="self-end px-2 text-xs text-warm-muted transition hover:text-warm">
          Full Player Page →
        </Link>
      )}
      </div>
    </div>
  );
}

function ChartLegend({ parts }: { parts: readonly PropLogPart[] }) {
  return (
    <div className="flex items-center gap-3 font-mono text-[10px] text-warm-muted">
      {parts.map((part, index) => (
        <span key={part.key} className="inline-flex items-center gap-1">
          <span className={cn("size-2", PART_SHADE[index] ?? PART_SHADE[0])} />
          {PART_LABEL[part.key]}
        </span>
      ))}
    </div>
  );
}

export function SideButton({ league, player, side }: { league: string; player: BroadcastPropPlayer; side: "over" | "under" }) {
  const { legs, toggle } = useSlip();
  const prop = player.prop;
  if (!prop) return null;
  const price = side === "over" ? prop.overPrice : prop.underPrice;
  if (price === 0) return null;
  const book = side === "over" ? prop.overBook : prop.underBook;
  const leg = propLeg({
    league,
    playerId: player.id,
    playerName: player.name,
    stat: prop.stat,
    line: prop.line,
    side,
    price,
    book,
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
        "rounded-full px-3 py-1.5 font-mono text-[11px] font-semibold transition",
        saved ? "border border-amber-400 bg-amber-400 text-black" : "border border-transparent bg-white/5 text-warm hover:bg-white/10",
      )}
    >
      {side === "over" ? "OVER" : "UNDER"} {prop.line} ({formatOdds(price)}){saved ? " ✓" : ""}
    </button>
  );
}
